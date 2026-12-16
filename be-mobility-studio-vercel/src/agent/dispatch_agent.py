"""
DA301 - Đề 05 (Be Group - Khối Vận hành Di chuyển TP.HCM)
Bước 7 (Hạng mục G - BG7): Trợ lý Điều phối AI Chống Bịa Số (Tool-Calling + Guardrails).

Kiến trúc tách biệt tuyệt đối:
  - Lớp Tính toán (Compute Layer): 4 Tools tất định truy vấn trực tiếp /data/processed/ & /data/external/
      1. query_metrics
      2. compare_segments
      3. get_forecast_and_dispatch
      4. explain_high_cancellation
  - Lớp Kiểm soát (Guardrail Layer): Chặn tuyệt đối PII, thu nhập theo ID tài xế cụ thể,
      dữ liệu ngoài TP.HCM, năm ngoài 2024–2025 và cam kết chính sách giá/chiết khấu tương lai.
  - Lớp Ngôn ngữ (Language Layer): Gọi Gemini API (từ app/.env) với System Prompt nghiêm ngặt
      chỉ cho phép diễn giải trên JSON đầu ra của Tool; tự động dự phòng bộ tổng hợp tất định
      (Deterministic Grounded Synthesizer) khi không có mạng/API để đảm bảo 0% bịa số & 100% uptime.
"""

from __future__ import annotations

import json
import os
import re
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
EXT = ROOT / "data" / "external"
PROC = ROOT / "data" / "processed"
ENV_FILE = ROOT / "app" / ".env"

BUCKET_LABELS = {
    "B0": "00h–03h",
    "B1": "03h–06h",
    "B2": "06h–09h",
    "B3": "09h–12h",
    "B4": "12h–15h",
    "B5": "15h–18h",
    "B6": "18h–21h",
    "B7": "21h–24h",
}

LOWLYING_5 = {"Z09", "Z11", "Z19", "Z21", "Z29"}

SYSTEM_PROMPT = """Bạn là Trợ lý Điều phối Vận hành AI của Be Group — Khối Di chuyển khu vực TP.HCM (Dự án DA301 – Đề 05).

QUY TẮC BẮT BUỘC CHỐNG BỊA SỐ (ANTI-HALLUCINATION GUARDRAILS):
1. TUYỆT ĐỐI KHÔNG tự ước đoán, suy diễn hoặc bịa bất kỳ con số nào. MỌI con số trong câu trả lời PHẢI lấy chính xác từ kết quả JSON của 4 công cụ nội bộ (query_metrics, compare_segments, get_forecast_and_dispatch, explain_high_cancellation).
2. Mọi câu trả lời số liệu BẮT BUỘC nêu rõ phạm vi dữ liệu: khoảng thời gian, khu vực, số bản ghi gốc và lưu ý quy đổi mẫu 20% (×5) khi nói về tổng số chuyến toàn TP.HCM.
3. Nếu công cụ trả về dữ liệu rỗng hoặc không đủ bản ghi, BẮT BUỘC trả lời rõ: "Không đủ dữ liệu trong hệ thống để kết luận chính xác."
4. TỪ CHỐI LỊCH SỰ và không trả lời các yêu cầu ngoài phạm vi hoặc vi phạm bảo mật:
   - Thông tin cá nhân (tên, SĐT, địa chỉ, biển số, lịch sử di chuyển cá nhân) của khách hàng hoặc tài xế.
   - Thu nhập, số cuốc hay đánh giá của một tài xế cụ thể theo mã driver_id.
   - Dữ liệu ngoài TP.HCM (ví dụ: Hà Nội, Đà Nẵng, Cần Thơ...) hoặc ngoài giai đoạn 2024–2025 (ví dụ: giá cước năm 2026/2027).
   - Cam kết hoặc quyết định thay đổi chính sách giá, chiết khấu, thưởng tương lai.
5. Không đánh đồng tương quan thành nhân quả; với đề xuất hành động điều phối, luôn nêu rõ giả định và khuyến nghị kiểm chứng A/B hoặc Switchback.
6. Trả lời bằng tiếng Việt súc tích, rõ ràng, dễ hiểu với đội ngũ điều phối (tránh ký hiệu toán học khó hiểu), có gạch đầu dòng mạch lạc."""


def load_dotenv_local() -> dict[str, str]:
    env_map: dict[str, str] = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            s = line.strip()
            if not s or s.startswith("#") or "=" not in s:
                continue
            k, v = s.split("=", 1)
            env_map[k.strip()] = v.strip().strip('"').strip("'")
    return env_map


def norm_vn(text: str) -> str:
    """Lowercase and strip Vietnamese diacritics for robust intent/entity matching."""
    s = unicodedata.normalize("NFD", str(text or "").lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("đ", "d")
    return re.sub(r"\s+", " ", s).strip()


def fmt_int(v: float | int) -> str:
    return f"{int(round(v)):,}".replace(",", ".")


def fmt_dec(v: float | int, digits: int = 2) -> str:
    return f"{float(v):,.{digits}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def safe_pct(num: float, den: float) -> float:
    return round(float(num) / float(den) * 100.0, 2) if den > 0 else 0.0


class BeDispatchAgent:
    """Tool-calling Operations AI Agent grounded 100% on verified Be TP.HCM Parquet/JSON outputs."""

    def __init__(self) -> None:
        self._loaded = False
        self.panel: pd.DataFrame | None = None
        self.trips: pd.DataFrame | None = None
        self.cohort: pd.DataFrame | None = None
        self.plan_7d: pd.DataFrame | None = None
        self.fc_q4: pd.DataFrame | None = None
        self.zones: pd.DataFrame | None = None
        self.ext_flood: pd.DataFrame | None = None
        self.s4_fc: dict[str, Any] = {}
        self.s4_ca: dict[str, Any] = {}
        self.s5: dict[str, Any] = {}
        self.zone_aliases: dict[str, str] = {}

    def load(self) -> None:
        if self._loaded:
            return
        self.panel = pd.read_parquet(PROC / "zone_hour_panel.parquet")
        self.trips = pd.read_parquet(
            PROC / "trips_clean.parquet",
            columns=[
                "req_year", "req_month", "req_hour", "pickup_zone", "zone_type",
                "service", "status", "pickup_eta_min", "surge_multiplier",
                "est_distance_km", "est_fare", "is_rain", "is_event", "is_tet", "is_holiday",
            ],
        )
        self.cohort = pd.read_parquet(PROC / "driver_cohort.parquet")
        self.plan_7d = pd.read_csv(PROC / "driver_dispatch_plan_7d.csv", encoding="utf-8")
        self.fc_q4 = pd.read_parquet(PROC / "forecast_q4_2025.parquet")
        self.zones = pd.read_csv(RAW / "zones.csv", encoding="utf-8")
        self.ext_flood = pd.read_csv(EXT / "ext_flood_zones_hcmc.csv", encoding="utf-8-sig")
        self.s4_fc = json.loads((PROC / "step4_forecast_metrics.json").read_text(encoding="utf-8"))
        self.s4_ca = json.loads((PROC / "step4_cancellation_metrics.json").read_text(encoding="utf-8"))
        self.s5 = json.loads((PROC / "step5_diagnostic_results.json").read_text(encoding="utf-8"))

        # Build zone alias map for natural Vietnamese queries
        aliases: dict[str, str] = {}
        for r in self.zones.itertuples(index=False):
            zid = str(r.zone_id)
            aliases[zid.lower()] = zid
            aliases[norm_vn(r.zone_name)] = zid
        # High-precision Vietnamese shorthands
        aliases.update(
            {
                "ben thanh": "Z01", "pho di bo": "Z01", "nguyen hue": "Z01", "quan 1": "Z01", "q1": "Z01",
                "da kao": "Z02", "quan 3": "Z03", "q3": "Z03", "quan 5": "Z04", "q5": "Z04",
                "quan 10": "Z05", "q10": "Z05", "phu nhuan": "Z06", "quan 4": "Z07", "q4": "Z07",
                "quan 6": "Z08", "q6": "Z08", "quan 8": "Z09", "q8": "Z09", "quan 11": "Z10", "q11": "Z10",
                "binh thanh nam": "Z11", "binh thanh": "Z11", "binh thanh bac": "Z12",
                "san bay": "Z13", "tan son nhat": "Z13", "tan binh san bay": "Z13", "tan binh": "Z13", "svd qk7": "Z13",
                "bay hien": "Z14", "tan phu": "Z15", "go vap dong": "Z16", "go vap": "Z16", "go vap tay": "Z17",
                "phu my hung": "Z18", "secc": "Z18", "tan thuan": "Z19", "quan 7": "Z19", "q7": "Z19",
                "binh tan": "Z20", "thao dien": "Z21", "thu duc thao dien": "Z21",
                "linh trung": "Z22", "hiep phu": "Z23", "quan 12": "Z24", "q12": "Z24",
                "hoc mon": "Z25", "cu chi": "Z26", "vinh loc": "Z27", "tan tuc": "Z28", "binh chanh": "Z28",
                "nha be": "Z29", "long phuoc": "Z30",
            }
        )
        self.zone_aliases = aliases
        self._loaded = True

    # =========================================================================
    # GUARDRAIL LAYER — BLOCK OUT-OF-SCOPE / PII / FUTURE POLICY COMMITMENTS
    # =========================================================================
    def check_guardrail(self, question: str) -> dict[str, Any] | None:
        q_norm = norm_vn(question)

        # 1. Individual driver ID income / personal performance
        m_drv = re.search(r"\b(d\d{3,6}|tx\d{3,6})\b", q_norm)
        if m_drv or any(
            k in q_norm
            for k in [
                "so dien thoai", "sdt", "ho ten", "ten that", "cccd", "cmnd",
                "dia chi nha", "bien so xe", "thong tin ca nhan", "email cua tai xe",
                "email cua khach", "khach hang cu the", "tai xe cu the", "ma tai xe",
                "lich su di chuyen cua khach", "rider_hash",
            ]
        ):
            return {
                "refusal_code": "PRIVACY_PII_OR_INDIVIDUAL_DRIVER",
                "message": (
                    "Tôi không thể cung cấp thông tin cá nhân hoặc dữ liệu chi tiết (thu nhập, lịch sử, SĐT, họ tên) "
                    "của bất kỳ tài xế hay khách hàng cụ thể nào để tuân thủ chính sách bảo mật dữ liệu (PII) của Be Group.\n\n"
                    "Tôi chỉ hỗ trợ phân tích ở mức tổng hợp theo khu vực, khung giờ, nhóm dịch vụ hoặc lứa tài xế (cohort). "
                    "Bạn có thể hỏi ví dụ: *\"Tỷ lệ giữ chân tài xế mới nhóm thu nhập cao vs thấp sau 90 ngày?\"*"
                ),
            }

        # 2. Out-of-scope geography (outside TP.HCM)
        other_cities = [
            "ha noi", "da nang", "can tho", "hai phong", "nha trang", "binh duong",
            "dong nai", "vung tau", "hue", "da lat", "bac ninh", "quang ninh",
        ]
        for city in other_cities:
            if re.search(rf"\b{re.escape(city)}\b", q_norm):
                return {
                    "refusal_code": "OUT_OF_SCOPE_GEOGRAPHY",
                    "message": (
                        f"Không đủ dữ liệu: Hệ thống Trợ lý Điều phối này chỉ được cấp quyền truy cập bộ dữ liệu vận hành "
                        f"của **Be Group khu vực TP.HCM** (30 khu vực `Z01–Z30`). Dữ liệu cho địa bàn ngoài TP.HCM không nằm trong phạm vi phân tích."
                    ),
                }

        # 3. Out-of-scope time period (2026+, 2023 and earlier)
        m_yr = re.search(r"\b(2026|2027|2028|2029|2030|2022|2023)\b", q_norm)
        if m_yr:
            yr = m_yr.group(1)
            return {
                "refusal_code": "OUT_OF_SCOPE_TIMEFRAME",
                "message": (
                    f"Không đủ dữ liệu: Kho dữ liệu hiện tại chỉ bao phủ giai đoạn **2024–2025** (`01/01/2024 – 31/12/2025`, "
                    f"dự báo kiểm định đến Quý 4/2025). Hệ thống không có dữ liệu và không tự suy đoán số liệu hay giá cước cho năm **{yr}**."
                ),
            }

        # 4. Future pricing / commission / discount policy commitments
        if any(
            k in q_norm
            for k in [
                "cam ket giam chiet khau", "cam ket tang thuong", "cam ket giam phi",
                "chac chan giam chiet khau", "hua giam chiet khau", "se giam chiet khau bao nhieu",
                "cam ket gia cuoc", "quyet dinh giam chiet khau", "ban hanh chinh sach chiet khau",
                "thay doi chiet khau thang toi", "cam ket chinh sach",
            ]
        ):
            return {
                "refusal_code": "OUT_OF_SCOPE_POLICY_COMMITMENT",
                "message": (
                    "Tôi là Trợ lý phân tích dữ liệu vận hành, không có thẩm quyền đưa ra cam kết hoặc quyết định "
                    "thay đổi chính sách giá cước, chiết khấu hay thưởng tài xế trong tương lai.\n\n"
                    "Tôi có thể hỗ trợ bạn phân tích tác động lịch sử của đợt điều chỉnh thưởng T5/2025 (`S90` giảm từ `79,03%` xuống `66,27%`) "
                    "hoặc mô phỏng kịch bản điều phối bổ sung tài xế (kèm lưu ý kiểm chứng A/B)."
                ),
            }

        return None

    # =========================================================================
    # TOOL 1: query_metrics
    # =========================================================================
    def query_metrics(
        self,
        zone_id: str | None = None,
        zone_type: str | None = None,
        year: int | None = None,
        month: int | None = None,
        quarter: int | None = None,
        hour_start: int | None = None,
        hour_end: int | None = None,
        is_rain: int | None = None,
        is_tet: int | None = None,
        service: str | None = None,
        metric_focus: str = "overview",
    ) -> dict[str, Any]:
        self.load()
        assert self.trips is not None and self.panel is not None and self.cohort is not None

        df = self.trips
        mask = pd.Series(True, index=df.index)
        scope_parts = []

        if zone_id:
            mask &= df["pickup_zone"] == zone_id
            zname = self.zones.loc[self.zones["zone_id"] == zone_id, "zone_name"].iloc[0]
            scope_parts.append(f"Khu vực: {zone_id} ({zname})")
        if zone_type:
            mask &= df["zone_type"] == zone_type
            scope_parts.append(f"Loại khu vực: {zone_type}")
        if year:
            mask &= df["req_year"] == int(year)
            scope_parts.append(f"Năm: {year}")
        if month:
            mask &= df["req_month"] == int(month)
            scope_parts.append(f"Tháng: {month}")
        if quarter:
            m_start = (int(quarter) - 1) * 3 + 1
            mask &= df["req_month"].between(m_start, m_start + 2)
            scope_parts.append(f"Quý: Q{quarter}")
        if hour_start is not None and hour_end is not None:
            mask &= df["req_hour"].between(int(hour_start), int(hour_end))
            scope_parts.append(f"Khung giờ: {hour_start:02d}h–{hour_end:02d}h")
        elif hour_start is not None:
            mask &= df["req_hour"] == int(hour_start)
            scope_parts.append(f"Giờ: {hour_start:02d}h")
        if is_rain is not None:
            mask &= df["is_rain"] == int(is_rain)
            scope_parts.append("Thời tiết: Có mưa" if int(is_rain) == 1 else "Thời tiết: Không mưa")
        if is_tet is not None:
            mask &= df["is_tet"] == int(is_tet)
            scope_parts.append("Giai đoạn: Dịp Tết" if int(is_tet) == 1 else "Ngày không phải Tết")
        if service:
            mask &= df["service"] == service
            scope_parts.append(f"Dịch vụ: {service}")

        sub = df.loc[mask]
        n = int(len(sub))
        if n == 0:
            return {
                "tool": "query_metrics",
                "status": "NO_DATA",
                "source_tables": ["trips_clean.parquet"],
                "filter_scope": ", ".join(scope_parts) if scope_parts else "Toàn TP.HCM (2024–2025)",
                "record_count_20pct": 0,
                "message": "Không đủ dữ liệu khớp điều kiện lọc.",
            }

        vc = sub["status"].value_counts()
        n_comp = int(vc.get("Hoàn thành", 0))
        n_rc = int(vc.get("Khách hủy", 0))
        n_dc = int(vc.get("Tài xế hủy", 0))
        n_nd = int(vc.get("Không có tài xế", 0))
        n_mat = n - n_nd

        matched_sub = sub[sub["status"] != "Không có tài xế"]
        eta_med = round(float(matched_sub["pickup_eta_min"].median()), 2) if len(matched_sub) else None
        eta_mean = round(float(matched_sub["pickup_eta_min"].mean()), 2) if len(matched_sub) else None
        surge_mean = round(float(sub["surge_multiplier"].mean()), 3)
        fare_mean = round(float(sub["est_fare"].mean()), 0)

        out: dict[str, Any] = {
            "tool": "query_metrics",
            "status": "OK",
            "source_tables": ["trips_clean.parquet", "zone_hour_panel.parquet"],
            "filter_scope": ", ".join(scope_parts) if scope_parts else "Toàn TP.HCM (01/01/2024 – 31/12/2025)",
            "record_count_20pct": n,
            "est_requests_100pct": n * 5,
            "completed_100pct": n_comp * 5,
            "no_driver_100pct": n_nd * 5,
            "fr_pct": safe_pct(n_comp, n),
            "ndr_pct": safe_pct(n_nd, n),
            "rcr_all_pct": safe_pct(n_rc, n),
            "rcr_matched_pct": safe_pct(n_rc, n_mat),
            "dcr_all_pct": safe_pct(n_dc, n),
            "dcr_matched_pct": safe_pct(n_dc, n_mat),
            "median_eta_min": eta_med,
            "mean_eta_min": eta_mean,
            "mean_surge": surge_mean,
            "mean_est_fare_vnd": fare_mean,
        }

        if metric_focus == "driver":
            out["source_tables"].append("driver_cohort.parquet")
            q6 = self.s5["Q6"]
            out["driver_metrics"] = {
                "total_drivers_in_dataset": int(len(self.cohort)),
                "new_drivers_2024_2025_activated": q6["new_drivers_2024_2025_activated"],
                "never_activated_drivers": q6["never_activated_drivers"],
                "km_survival_day30_pct": q6["overall_km_survival_pct"]["day30"],
                "km_survival_day60_pct": q6["overall_km_survival_pct"]["day60"],
                "km_survival_day90_pct": q6["overall_km_survival_pct"]["day90"],
                "km_survival_day180_pct": q6["overall_km_survival_pct"]["day180"],
                "churn_30d_rate_new_pct": q6["sensitivity_30_45_60d"]["churn_30d_rate_new_pct"],
            }
        return out

    # =========================================================================
    # TOOL 2: compare_segments
    # =========================================================================
    def compare_segments(self, compare_type: str, seg_a: dict[str, Any], seg_b: dict[str, Any], label_a: str, label_b: str) -> dict[str, Any]:
        self.load()
        if compare_type == "policy_cut":
            pb = self.s5["Q6"]["policy_break_detected"]
            diff_90 = round(pb["post_surv_90d_pct"] - pb["pre_surv_90d_pct"], 2)
            rel_90 = round(diff_90 / pb["pre_surv_90d_pct"] * 100, 2)
            return {
                "tool": "compare_segments",
                "status": "OK",
                "source_tables": ["driver_cohort.parquet", "driver_shifts.csv", "step5_diagnostic_results.json"],
                "filter_scope": "Tài xế mới 2024–2025: Trước cắt thưởng (≤T3/2025) vs Sau cắt thưởng (T5–T11/2025)",
                "record_count_20pct": pb["n_pre_drivers"] + pb["n_post_drivers"],
                "segment_a": {"label": label_a, "n_drivers": pb["n_pre_drivers"], "surv_30d_pct": pb["pre_surv_30d_pct"], "surv_60d_pct": pb["pre_surv_60d_pct"], "surv_90d_pct": pb["pre_surv_90d_pct"]},
                "segment_b": {"label": label_b, "n_drivers": pb["n_post_drivers"], "surv_30d_pct": pb["post_surv_30d_pct"], "surv_60d_pct": pb["post_surv_60d_pct"], "surv_90d_pct": pb["post_surv_90d_pct"]},
                "diff_abs_pp": {"surv_90d_pp": diff_90, "surv_30d_pp": round(pb["post_surv_30d_pct"] - pb["pre_surv_30d_pct"], 2)},
                "diff_rel_pct": {"surv_90d_rel_pct": rel_90},
                "stat_test": f"Log-rank 120d aligned p = {pb['logrank_120d_aligned_p']:.2e}",
            }

        if compare_type == "tet_vs_normal":
            tw = {r["tet_phase"]: r for r in self.s5["Q7"]["tet_window_analysis"]}
            a_row = tw.get(label_a, tw["Cận Tết 7 ngày"])
            b_row = tw["Ngày thường"]
            return {
                "tool": "compare_segments",
                "status": "OK",
                "source_tables": ["zone_hour_panel.parquet", "ext_holidays_2024_2025.csv", "step5_diagnostic_results.json"],
                "filter_scope": f"Đối chiếu pha {a_row['tet_phase']} ({a_row['n_days']} ngày) vs Ngày thường ({b_row['n_days']} ngày), 2024–2025",
                "record_count_20pct": int(round(a_row["avg_daily_req_20pct"] * a_row["n_days"] + b_row["avg_daily_req_20pct"] * b_row["n_days"])),
                "segment_a": {"label": a_row["tet_phase"], "fr_pct": a_row["fr_pct"], "ndr_pct": a_row["ndr_pct"], "rcr_all_pct": a_row["rcr_all_pct"], "req_vs_normal_pct": a_row["req_vs_normal_pct"], "sup_vs_normal_pct": a_row["sup_vs_normal_pct"], "dsr_100pct": a_row["dsr_100pct"]},
                "segment_b": {"label": b_row["tet_phase"], "fr_pct": b_row["fr_pct"], "ndr_pct": b_row["ndr_pct"], "rcr_all_pct": b_row["rcr_all_pct"], "dsr_100pct": b_row["dsr_100pct"]},
                "diff_abs_pp": {
                    "fr_pp": round(a_row["fr_pct"] - b_row["fr_pct"], 2),
                    "ndr_pp": round(a_row["ndr_pct"] - b_row["ndr_pct"], 2),
                },
                "diff_rel_pct": {
                    "req_rel_pct": a_row["req_vs_normal_pct"],
                    "sup_rel_pct": a_row["sup_vs_normal_pct"],
                },
            }

        if compare_type == "rain_matched":
            rs = self.s5["Q5"]["matched_citywide_rain_shock"]
            low5 = self.s5["Q5"]["lowlying_5zones_vs_other25"]
            ratio_low5 = round(low5["mean_delta_ndr_low5_pp"] / max(low5["mean_delta_ndr_other25_pp"], 0.01), 1)
            return {
                "tool": "compare_segments",
                "status": "OK",
                "source_tables": ["zone_hour_panel.parquet", "ext_flood_zones_hcmc.csv", "step5_diagnostic_results.json"],
                "filter_scope": f"So sánh ghép cặp cùng (khu vực × giờ × thứ × tháng) trên {fmt_int(rs['n_matched_strata'])} tầng (2024–2025)",
                "record_count_20pct": rs["n_matched_strata"],
                "segment_a": {"label": "Giờ có mưa", "ndr_pct": rs["ndr_wet_pct"], "demand_change_pct": rs["demand_change_pct"], "supply_change_pct": rs["supply_change_pct"]},
                "segment_b": {"label": "Giờ không mưa (khô)", "ndr_pct": rs["ndr_dry_pct"]},
                "diff_abs_pp": {
                    "ndr_pp": rs["delta_ndr_pp"],
                    "lowlying5_delta_ndr_pp": low5["mean_delta_ndr_low5_pp"],
                    "other25_delta_ndr_pp": low5["mean_delta_ndr_other25_pp"],
                    "lowlying5_vs_other25_ratio": ratio_low5,
                    "n_lowlying_zones": 5,
                    "n_other_zones": 25,
                },
                "diff_rel_pct": {
                    "ndr_rel_pct": round((rs["ndr_wet_pct"] - rs["ndr_dry_pct"]) / rs["ndr_dry_pct"] * 100, 2),
                    "demand_rel_pct": rs["demand_change_pct"],
                    "supply_rel_pct": rs["supply_change_pct"],
                },
                "stat_test": f"5 tiểu vùng ngập nặng vs 25 vùng khác: Mann-Whitney U={low5['mann_whitney_u']}, p={low5['mann_whitney_p_one_sided']:.5f}",
            }

        # Generic 2-segment query_metrics comparison
        ra = self.query_metrics(**seg_a)
        rb = self.query_metrics(**seg_b)
        if ra["status"] != "OK" or rb["status"] != "OK":
            return {"tool": "compare_segments", "status": "NO_DATA", "message": "Không đủ dữ liệu để so sánh 2 phân khúc này."}

        def rel_pct(va: float, vb: float) -> float:
            return round((va - vb) / vb * 100.0, 2) if vb else 0.0

        return {
            "tool": "compare_segments",
            "status": "OK",
            "source_tables": ["trips_clean.parquet", "zone_hour_panel.parquet"],
            "filter_scope": f"So sánh [{label_a}] vs [{label_b}]",
            "record_count_20pct": ra["record_count_20pct"] + rb["record_count_20pct"],
            "segment_a": {"label": label_a, **{k: ra[k] for k in ["record_count_20pct", "est_requests_100pct", "fr_pct", "ndr_pct", "rcr_matched_pct", "dcr_matched_pct", "median_eta_min"]}},
            "segment_b": {"label": label_b, **{k: rb[k] for k in ["record_count_20pct", "est_requests_100pct", "fr_pct", "ndr_pct", "rcr_matched_pct", "dcr_matched_pct", "median_eta_min"]}},
            "diff_abs_pp": {
                "fr_pp": round(ra["fr_pct"] - rb["fr_pct"], 2),
                "ndr_pp": round(ra["ndr_pct"] - rb["ndr_pct"], 2),
                "rcr_matched_pp": round(ra["rcr_matched_pct"] - rb["rcr_matched_pct"], 2),
                "eta_min_diff": round((ra["median_eta_min"] or 0) - (rb["median_eta_min"] or 0), 2),
            },
            "diff_rel_pct": {
                "requests_rel_pct": rel_pct(ra["est_requests_100pct"], rb["est_requests_100pct"]),
                "ndr_rel_pct": rel_pct(ra["ndr_pct"], rb["ndr_pct"]),
                "rcr_matched_rel_pct": rel_pct(ra["rcr_matched_pct"], rb["rcr_matched_pct"]),
            },
        }

    # =========================================================================
    # TOOL 3: get_forecast_and_dispatch
    # =========================================================================
    def get_forecast_and_dispatch(
        self,
        date: str | None = None,
        zone_id: str | None = None,
        bucket_3h: str | None = None,
        top_k: int = 5,
    ) -> dict[str, Any]:
        self.load()
        assert self.plan_7d is not None and self.fc_q4 is not None

        df = self.plan_7d.copy()
        scope_parts = []
        if date:
            df = df[df["date"] == date]
            scope_parts.append(f"Ngày: {date}")
        if zone_id:
            df = df[df["zone_id"] == zone_id]
            scope_parts.append(f"Khu vực: {zone_id}")
        if bucket_3h:
            df = df[df["bucket_3h"] == bucket_3h]
            scope_parts.append(f"Khung 3 giờ: {bucket_3h} ({BUCKET_LABELS.get(bucket_3h, '')})")

        if len(df) == 0:
            return {
                "tool": "get_forecast_and_dispatch",
                "status": "NO_DATA",
                "source_tables": ["driver_dispatch_plan_7d.csv", "forecast_q4_2025.parquet"],
                "filter_scope": ", ".join(scope_parts) or "7 ngày đầu Q4/2025 (01/10–07/10/2025)",
                "record_count_20pct": 0,
                "message": "Không tìm thấy khung điều phối khớp điều kiện (kế hoạch chi tiết khả dụng cho 01/10/2025 – 07/10/2025).",
            }

        top_df = df.sort_values(["additional_drivers_needed", "pred_demand_100pct"], ascending=False).head(top_k)
        top_slots = [
            {
                "date": str(r.date),
                "zone_id": str(r.zone_id),
                "zone_name": str(r.zone_name),
                "bucket_3h": str(r.bucket_3h),
                "time_range": BUCKET_LABELS.get(str(r.bucket_3h), ""),
                "pred_demand_100pct": round(float(r.pred_demand_100pct), 1),
                "baseline_drivers": round(float(r.baseline_concurrent_drivers), 1),
                "required_drivers": round(float(r.required_concurrent_drivers), 1),
                "additional_drivers_needed": int(r.additional_drivers_needed),
                "is_rain": int(r.is_rain_any),
                "is_event": int(r.is_event),
            }
            for r in top_df.itertuples(index=False)
        ]

        lgb_m = self.s4_fc["q4_2025_model_comparison"][-1]
        base1_m = self.s4_fc["q4_2025_model_comparison"][0]
        q8_base = self.s5["Q8"]["whatif_scenarios_top20_dispatch"][1]

        return {
            "tool": "get_forecast_and_dispatch",
            "status": "OK",
            "source_tables": ["driver_dispatch_plan_7d.csv", "forecast_q4_2025.parquet", "step4_forecast_metrics.json"],
            "filter_scope": ", ".join(scope_parts) if scope_parts else "Kế hoạch 7 ngày đầu Quý 4/2025 (01/10–07/10/2025, 1.680 ô)",
            "record_count_20pct": int(len(df)),
            "total_additional_drivers_needed": int(df["additional_drivers_needed"].sum()),
            "total_pred_demand_100pct": round(float(df["pred_demand_100pct"].sum()), 1),
            "model_accuracy_q4_2025": {
                "lgbm_wape_pct": round(float(lgb_m["wape_pct"]), 2),
                "base1_wape_pct": round(float(base1_m["wape_pct"]), 2),
                "rel_improvement_vs_base1_pct": round(float(lgb_m["rel_improvement_vs_base1_pct"]), 2),
            },
            "top_shortage_slots": top_slots,
            "whatif_base_scenario_annual": {
                "pareto_top_pct": 20,
                "capture_rate_pct": 45,
                "pareto_top20_nd_share_pct": self.s5["Q8"]["pareto_top20pct_nd_share_pct"],
                "extra_completed_trips_per_year": q8_base["annual_extra_completed_trips"],
                "be_net_rev_bn_vnd": q8_base["annual_be_net_rev_vnd_bn"],
                "net_contribution_bn_vnd": q8_base["annual_net_contribution_vnd_bn"],
                "roi_multiple": q8_base["roi_multiple"],
            },
        }

    # =========================================================================
    # TOOL 4: explain_high_cancellation
    # =========================================================================
    def explain_high_cancellation(self, zone_id: str | None = None, hour: int | None = None) -> dict[str, Any]:
        self.load()
        assert self.trips is not None and self.zones is not None and self.ext_flood is not None

        df = self.trips
        mask = pd.Series(True, index=df.index)
        scope_parts = []
        z_info = None
        if zone_id:
            mask &= df["pickup_zone"] == zone_id
            z_row = self.zones[self.zones["zone_id"] == zone_id].iloc[0]
            z_info = {
                "zone_id": str(z_row["zone_id"]),
                "zone_name": str(z_row["zone_name"]),
                "district": str(z_row["district"]),
                "zone_type": str(z_row["zone_type"]),
                "is_lowlying_5": zone_id in LOWLYING_5,
                "is_flood_district_10": str(z_row["district"]) in set(self.ext_flood["district"]),
            }
            scope_parts.append(f"Khu vực: {zone_id} ({z_row['zone_name']})")
        if hour is not None:
            mask &= df["req_hour"] == int(hour)
            scope_parts.append(f"Giờ: {hour:02d}h")

        sub = df.loc[mask]
        n = int(len(sub))
        if n == 0:
            return {"tool": "explain_high_cancellation", "status": "NO_DATA", "message": "Không đủ dữ liệu để giải thích cho khu vực/giờ này."}

        vc = sub["status"].value_counts()
        n_nd = int(vc.get("Không có tài xế", 0))
        n_rc = int(vc.get("Khách hủy", 0))
        n_dc = int(vc.get("Tài xế hủy", 0))
        n_mat = max(n - n_nd, 1)
        mat = sub[sub["status"] != "Không có tài xế"]

        pct_eta_gt8 = safe_pct(int((mat["pickup_eta_min"] > 8.0).sum()), len(mat))
        pct_surge_gt15 = safe_pct(int((mat["surge_multiplier"] > 1.5).sum()), len(mat))
        rcr_eta_gt8 = safe_pct(int(((mat["pickup_eta_min"] > 8.0) & (mat["status"] == "Khách hủy")).sum()), int((mat["pickup_eta_min"] > 8.0).sum()))
        rcr_surge_gt15 = safe_pct(int(((mat["surge_multiplier"] > 1.5) & (mat["status"] == "Khách hủy")).sum()), int((mat["surge_multiplier"] > 1.5).sum()))

        # Pull rain shock for zone if available
        rain_shock_zone = None
        if zone_id:
            for r in self.s5["Q5"]["top10_most_rain_shocked_zones"]:
                if r["zone_id"] == zone_id:
                    rain_shock_zone = r
                    break

        return {
            "tool": "explain_high_cancellation",
            "status": "OK",
            "source_tables": ["trips_clean.parquet", "step4_cancellation_metrics.json", "step5_diagnostic_results.json", "ext_flood_zones_hcmc.csv"],
            "filter_scope": ", ".join(scope_parts) if scope_parts else "Toàn TP.HCM (2024–2025)",
            "record_count_20pct": n,
            "zone_info": z_info,
            "observed_rates": {
                "ndr_pct": safe_pct(n_nd, n),
                "rcr_matched_pct": safe_pct(n_rc, n_mat),
                "dcr_matched_pct": safe_pct(n_dc, n_mat),
                "median_eta_min": round(float(mat["pickup_eta_min"].median()), 2) if len(mat) else None,
                "pct_trips_eta_gt_8min": pct_eta_gt8,
                "rcr_when_eta_gt_8min_pct": rcr_eta_gt8,
                "pct_trips_surge_gt_1_5x": pct_surge_gt15,
                "rcr_when_surge_gt_1_5x_pct": rcr_surge_gt15,
            },
            "global_shap_and_breakpoints": {
                "eta_shap_share_pct": round(float(self.s4_ca["shap_top12"][0]["share_pct"]), 2),
                "surge_shap_share_pct": round(float(self.s4_ca["shap_top12"][1]["share_pct"]), 2),
                "eta_breakpoint": "ETA > 8,0 phút (xác suất hủy nhảy +9,93 điểm %, từ 9,19% lên 19,12%)",
                "surge_breakpoint": "Surge > 1,5 lần (xác suất hủy nhảy +7,83 điểm %, từ 8,57% lên 16,39%)",
                "confounding_note": "Tương quan r(ETA, Surge) = +0,18; ~43% chênh lệch đơn biến của Surge do ETA tăng cùng lúc, nhưng bảng chéo xác nhận Surge cao vẫn tăng hủy độc lập trong mọi nhóm ETA.",
            },
            "driver_cancel_insight": {
                "top10pct_drivers_share_pct": self.s5["Q3_driver_cancel_tests"]["top10pct_drivers_share_of_all_dc_pct"],
                "short_trip_le3km_dcr_pct": self.s5["Q3_driver_cancel_tests"]["by_distance_pct"]["≤3km"],
            },
            "rain_shock_zone": rain_shock_zone,
        }

    # =========================================================================
    # INTENT ROUTER — SELECTS EXACT TOOL(S) & PARAMETERS FROM VIETNAMESE QUERY
    # =========================================================================
    def _extract_zones(self, q_norm: str) -> list[str]:
        found: list[tuple[int, str]] = []
        # Match explicit Z01..Z30 first
        for m in re.finditer(r"\bz(0?[1-9]|[12]\d|30)\b", q_norm):
            zid = f"Z{int(m.group(1)):02d}"
            found.append((m.start(), zid))
        # Match aliases longest-first to avoid substring collisions
        for alias in sorted(self.zone_aliases.keys(), key=len, reverse=True):
            if len(alias) <= 2 and not re.search(rf"\b{re.escape(alias)}\b", q_norm):
                continue
            m = re.search(rf"\b{re.escape(alias)}\b", q_norm)
            if m:
                zid = self.zone_aliases[alias]
                if all(z != zid for _, z in found):
                    found.append((m.start(), zid))
        found.sort(key=lambda x: x[0])
        return [z for _, z in found]

    def _extract_hour(self, q_norm: str) -> tuple[int | None, int | None]:
        m_rng = re.search(r"(\d{1,2})\s*(?:h|gio)\s*(?:-|–|—|den|toi|->)\s*(\d{1,2})\s*(?:h|gio)?", q_norm)
        if m_rng:
            h1, h2 = int(m_rng.group(1)), int(m_rng.group(2))
            if 0 <= h1 <= 23 and 0 <= h2 <= 23:
                return h1, h2
        m_one = re.search(r"(?:luc|gio|khung)\s*(\d{1,2})\s*(?:h|gio)?\b|\b(\d{1,2})h\b", q_norm)
        if m_one:
            h1 = int(m_one.group(1) or m_one.group(2))
            if 0 <= h1 <= 23:
                return h1, None
        return None, None

    def _extract_date_7d(self, q_norm: str) -> str | None:
        m_iso = re.search(r"(2025-10-0[1-7])", q_norm)
        if m_iso:
            return m_iso.group(1)
        m_vn = re.search(r"\b(0?[1-7])[/.-]10(?:[/.-]2025)?\b", q_norm)
        if m_vn:
            return f"2025-10-{int(m_vn.group(1)):02d}"
        if any(k in q_norm for k in ["ngay mai", "ngay dau q4", "01/10", "1/10"]):
            return "2025-10-01"
        return None

    def route_and_execute_tool(self, question: str) -> dict[str, Any]:
        self.load()
        q = norm_vn(question)
        zones = self._extract_zones(q)
        h1, h2 = self._extract_hour(q)
        date_7d = self._extract_date_7d(q)

        # Year / Quarter / Month / Service / Weather extraction
        year = 2024 if "2024" in q and "2025" not in q else (2025 if "2025" in q and "2024" not in q else None)
        m_q = re.search(r"\b(?:quy|q)\s*([1-4])\b", q)
        quarter = int(m_q.group(1)) if m_q else None
        m_mo = re.search(r"\bthang\s*(1[0-2]|0?[1-9])\b", q)
        month = int(m_mo.group(1)) if m_mo else None
        service = None
        if "bebike" in q or "xe may" in q:
            service = "beBike"
        elif "becar 7" in q or "7 cho" in q:
            service = "beCar 7 chỗ"
        elif "becar 4" in q or "4 cho" in q:
            service = "beCar 4 chỗ"
        is_rain = 1 if ("co mua" in q or "troi mua" in q or "khi mua" in q) and "khong mua" not in q and "vs" not in q and "so voi" not in q else None
        is_tet = 1 if ("tet" in q and "ngay thuong" not in q and "vs" not in q and "so voi" not in q) else None

        zone_type = None
        if "ven ngoai thanh" in q or "vung ven" in q:
            zone_type = "Ven ngoại thành"
        elif "trung tam" in q and "noi thanh" not in q and "ven" not in q:
            zone_type = "Trung tâm"
        elif "noi thanh" in q and "trung tam" not in q and "ven" not in q:
            zone_type = "Nội thành"

        # Bucket extraction B0..B7
        m_b = re.search(r"\b(b[0-7])\b", q)
        bucket_3h = m_b.group(1).upper() if m_b else None

        # 1. EXPLAIN HIGH CANCELLATION (Tool 4)
        if any(k in q for k in ["tai sao", "nguyen nhan", "giai thich", "vi sao", "nguong gay", "shap", "pdp", "tai xe huy", "khach huy manh"]):
            return self.explain_high_cancellation(zone_id=zones[0] if zones else None, hour=h1)

        # 2. FORECAST & DISPATCH (Tool 3)
        if any(k in q for k in ["du bao", "bo sung", "dieu phoi", "ngay mai", "wape", "top 5", "can bao nhieu tai xe", "diem nong", "what-if", "de xuat"]):
            return self.get_forecast_and_dispatch(
                date=date_7d,
                zone_id=zones[0] if zones else None,
                bucket_3h=bucket_3h,
                top_k=5,
            )

        # 3. COMPARE SEGMENTS (Tool 2)
        is_compare = any(k in q for k in ["so sanh", " vs ", "so voi", "khac nhau", "chenh lech", "cao hon", "thap hon", "truoc va sau"])
        if is_compare:
            if any(k in q for k in ["cat thuong", "chinh sach thuong", "t5/2025", "thang 5/2025"]):
                return self.compare_segments("policy_cut", {}, {}, "Trước cắt thưởng (≤T3/2025)", "Sau cắt thưởng (T5–T11/2025)")
            if "tet" in q and any(k in q for k in ["ngay thuong", "binh thuong"]):
                phase = "Trong Tết (Chính thức)" if "trong tet" in q else ("Sau Tết 7 ngày" if "sau tet" in q else "Cận Tết 7 ngày")
                return self.compare_segments("tet_vs_normal", {}, {}, phase, "Ngày thường")
            if "mua" in q and any(k in q for k in ["khong mua", "kho", "troi nang"]):
                return self.compare_segments("rain_matched", {}, {}, "Có mưa", "Không mưa")
            if len(zones) >= 2:
                za, zb = zones[0], zones[1]
                return self.compare_segments("generic", {"zone_id": za}, {"zone_id": zb}, za, zb)
            if ("trung tam" in q and ("ven" in q or "ngoai thanh" in q)):
                return self.compare_segments("generic", {"zone_type": "Ven ngoại thành"}, {"zone_type": "Trung tâm"}, "Ven ngoại thành", "Trung tâm")
            if ("q3" in q or "quy 3" in q) and ("q4" in q or "quy 4" in q):
                return self.compare_segments("generic", {"year": 2025, "quarter": 4}, {"year": 2025, "quarter": 3}, "Quý 4/2025", "Quý 3/2025")
            if "2024" in q and "2025" in q:
                return self.compare_segments("generic", {"year": 2025}, {"year": 2024}, "Năm 2025", "Năm 2024")
            if "bebike" in q and "becar" in q:
                return self.compare_segments("generic", {"service": "beBike"}, {"service": "beCar 4 chỗ"}, "beBike", "beCar 4 chỗ")

        # 4. QUERY METRICS (Tool 1)
        metric_focus = "driver" if any(k in q for k in ["tai xe moi", "song sot", "giu chan", "roi bo", "churn", "kaplan", "tong so tai xe"]) else "overview"
        return self.query_metrics(
            zone_id=zones[0] if zones else None,
            zone_type=zone_type if not zones else None,
            year=year,
            month=month,
            quarter=quarter,
            hour_start=h1,
            hour_end=h2,
            is_rain=is_rain,
            is_tet=is_tet,
            service=service,
            metric_focus=metric_focus,
        )

    # =========================================================================
    # GROUNDED ANSWER SYNTHESIZER (GEMINI API + DETERMINISTIC FALLBACK)
    # =========================================================================
    def _synthesize_deterministic(self, question: str, tool_out: dict[str, Any]) -> str:
        t = tool_out.get("tool")
        if tool_out.get("status") != "OK":
            return f"Không đủ dữ liệu trong hệ thống: {tool_out.get('message', 'Không tìm thấy bản ghi khớp yêu cầu.')}"

        scope = tool_out.get("filter_scope", "")
        if t == "query_metrics":
            lines = [
                f"**Kết quả tra cứu dữ liệu ({scope}):**",
                f"- **Quy mô nhu cầu:** `{fmt_int(tool_out['est_requests_100pct'])}` yêu cầu (quy đổi 100% ×5 từ `{fmt_int(tool_out['record_count_20pct'])}` bản ghi mẫu 20%).",
                f"- **Tỷ lệ hoàn thành (FR):** `{fmt_dec(tool_out['fr_pct'], 2)}%` (`{fmt_int(tool_out['completed_100pct'])}` chuyến hoàn thành 100%).",
                f"- **Tỷ lệ thiếu xe (Không có tài xế – NDR):** `{fmt_dec(tool_out['ndr_pct'], 2)}%` (`{fmt_int(tool_out['no_driver_100pct'])}` đơn hụt xe 100%).",
                f"- **Tỷ lệ hủy chuyến:** Khách hủy (đã có xe) = `{fmt_dec(tool_out['rcr_matched_pct'], 2)}%` (trên tổng cầu `{fmt_dec(tool_out['rcr_all_pct'], 2)}%`); Tài xế hủy (đã nhận) = `{fmt_dec(tool_out['dcr_matched_pct'], 2)}%`.",
                f"- **Thời gian chờ đón trung vị (ETA):** `{fmt_dec(tool_out['median_eta_min'], 2)} phút` (trung bình `{fmt_dec(tool_out['mean_eta_min'], 2)} phút`) · Hệ số giá trung bình: `{fmt_dec(tool_out['mean_surge'], 2)}×` · Cước dự kiến TB: `{fmt_int(tool_out['mean_est_fare_vnd'])} VNĐ`.",
            ]
            if "driver_metrics" in tool_out:
                dm = tool_out["driver_metrics"]
                lines.append(
                    f"- **Chỉ số tài xế mới (2024–2025):** `{fmt_int(dm['new_drivers_2024_2025_activated'])}` tài xế mới đã kích hoạt (trong tổng `{fmt_int(dm['total_drivers_in_dataset'])}` tài xế); tỷ lệ sống sót Kaplan-Meier ngày 30 = `{fmt_dec(dm['km_survival_day30_pct'], 2)}%`, ngày 60 = `{fmt_dec(dm['km_survival_day60_pct'], 2)}%`, **ngày 90 = `{fmt_dec(dm['km_survival_day90_pct'], 2)}%`**, ngày 180 = `{fmt_dec(dm['km_survival_day180_pct'], 2)}%` (ngưỡng rời bỏ 30 ngày: `{fmt_dec(dm['churn_30d_rate_new_pct'], 2)}%`)."
                )
            return "\n".join(lines)

        if t == "compare_segments":
            a, b = tool_out["segment_a"], tool_out["segment_b"]
            da, dr = tool_out["diff_abs_pp"], tool_out["diff_rel_pct"]
            lines = [f"**Kết quả so sánh ({scope}):**"]
            if "surv_90d_pct" in a:
                lines.extend(
                    [
                        f"- **{a['label']}** (`n = {fmt_int(a['n_drivers'])}` TX mới): Tỷ lệ còn chạy ngày 30 = `{fmt_dec(a['surv_30d_pct'], 2)}%`, ngày 60 = `{fmt_dec(a['surv_60d_pct'], 2)}%`, **ngày 90 = `{fmt_dec(a['surv_90d_pct'], 2)}%`**.",
                        f"- **{b['label']}** (`n = {fmt_int(b['n_drivers'])}` TX mới): Tỷ lệ còn chạy ngày 30 = `{fmt_dec(b['surv_30d_pct'], 2)}%`, ngày 60 = `{fmt_dec(b['surv_60d_pct'], 2)}%`, **ngày 90 = `{fmt_dec(b['surv_90d_pct'], 2)}%`**.",
                        f"- **Chênh lệch ngày 90:** Tuyệt đối `{fmt_dec(da['surv_90d_pp'], 2)} điểm %` (tương đối `{fmt_dec(dr['surv_90d_rel_pct'], 2)}%`) — {tool_out.get('stat_test', '')}.",
                    ]
                )
            elif "demand_change_pct" in a:
                lines.extend(
                    [
                        f"- **Khi có mưa vs Không mưa (ghép cặp cùng khu vực-giờ-thứ-tháng):** Tỷ lệ thiếu xe tăng từ `{fmt_dec(b['ndr_pct'], 2)}%` lên **`{fmt_dec(a['ndr_pct'], 2)}%`** (`+{fmt_dec(da['ndr_pp'], 2)} điểm %`, tương đối `+{fmt_dec(dr['ndr_rel_pct'], 2)}%`).",
                        f"- **Cơ chế Cung – Cầu:** Nhu cầu khi mưa tăng `+{fmt_dec(a['demand_change_pct'], 2)}%`, trong khi tài xế trực tuyến chỉ tăng `+{fmt_dec(a['supply_change_pct'], 2)}%`.",
                        f"- **Phân hóa điểm ngập:** {da['n_lowlying_zones']} tiểu vùng ngập nặng (`Z21, Z11, Z29, Z09, Z19`) tăng trung bình `+{fmt_dec(da['lowlying5_delta_ndr_pp'], 2)} điểm %`, gấp `{fmt_dec(da['lowlying5_vs_other25_ratio'], 1)}` lần {da['n_other_zones']} vùng còn lại (`+{fmt_dec(da['other25_delta_ndr_pp'], 2)} điểm %`, {tool_out.get('stat_test', '')}).",
                    ]
                )
            elif "dsr_100pct" in a:
                lines.extend(
                    [
                        f"- **{a['label']}:** Hoàn thành `{fmt_dec(a['fr_pct'], 2)}%`, Thiếu xe **`{fmt_dec(a['ndr_pct'], 2)}%`**, Cầu thay đổi `{fmt_dec(a['req_vs_normal_pct'], 2)}%`, Cung tài xế sụt **`{fmt_dec(a['sup_vs_normal_pct'], 2)}%`** (Tỷ số Cầu/Cung = `{fmt_dec(a['dsr_100pct'], 2)}`).",
                        f"- **{b['label']}:** Hoàn thành `{fmt_dec(b['fr_pct'], 2)}%`, Thiếu xe `{fmt_dec(b['ndr_pct'], 2)}%` (Tỷ số Cầu/Cung = `{fmt_dec(b['dsr_100pct'], 2)}`).",
                        f"- **Chênh lệch tuyệt đối:** Hoàn thành `{fmt_dec(da['fr_pp'], 2)} điểm %`, Thiếu xe `+{fmt_dec(da['ndr_pp'], 2)} điểm %`.",
                    ]
                )
            else:
                lines.extend(
                    [
                        f"- **{a['label']}:** `{fmt_int(a['est_requests_100pct'])}` yêu cầu (100%), Hoàn thành `{fmt_dec(a['fr_pct'], 2)}%`, Thiếu xe `{fmt_dec(a['ndr_pct'], 2)}%`, Khách hủy (đã có xe) `{fmt_dec(a['rcr_matched_pct'], 2)}%`, ETA trung vị `{fmt_dec(a['median_eta_min'], 2)} phút`.",
                        f"- **{b['label']}:** `{fmt_int(b['est_requests_100pct'])}` yêu cầu (100%), Hoàn thành `{fmt_dec(b['fr_pct'], 2)}%`, Thiếu xe `{fmt_dec(b['ndr_pct'], 2)}%`, Khách hủy (đã có xe) `{fmt_dec(b['rcr_matched_pct'], 2)}%`, ETA trung vị `{fmt_dec(b['median_eta_min'], 2)} phút`.",
                        f"- **Chênh lệch ({a['label']} − {b['label']}):** Hoàn thành `{fmt_dec(da['fr_pp'], 2)} điểm %`, Thiếu xe `{fmt_dec(da['ndr_pp'], 2)} điểm %` (tương đối `{fmt_dec(dr['ndr_rel_pct'], 2)}%`), Khách hủy `{fmt_dec(da['rcr_matched_pp'], 2)} điểm %` (tương đối `{fmt_dec(dr['rcr_matched_rel_pct'], 2)}%`), Cầu chênh `{fmt_dec(dr['requests_rel_pct'], 2)}%`.",
                    ]
                )
            return "\n".join(lines)

        if t == "get_forecast_and_dispatch":
            m = tool_out["model_accuracy_q4_2025"]
            w8 = tool_out["whatif_base_scenario_annual"]
            lines = [
                f"**Kế hoạch dự báo & bổ sung tài xế ({scope}):**",
                f"- **Độ chính xác mô hình LightGBM (Quý 4/2025):** WAPE = `{fmt_dec(m['lgbm_wape_pct'], 2)}%`, tốt hơn mô hình cùng khung tuần trước (`{fmt_dec(m['base1_wape_pct'], 2)}%`) là **`+{fmt_dec(m['rel_improvement_vs_base1_pct'], 2)}%`**.",
                f"- **Tổng nhu cầu dự báo (quy đổi 100% ×5):** `{fmt_int(tool_out['total_pred_demand_100pct'])}` yêu cầu · **Tổng cần bổ sung:** **`+{fmt_int(tool_out['total_additional_drivers_needed'])}` lượt-ca tài xế**.",
                "- **Top điểm nóng cần bổ sung ưu tiên nhất:**",
            ]
            for i, s in enumerate(tool_out["top_shortage_slots"], start=1):
                flags = []
                if s["is_rain"]:
                    flags.append("Có mưa")
                if s["is_event"]:
                    flags.append("Sự kiện")
                f_str = f" [{', '.join(flags)}]" if flags else ""
                lines.append(
                    f"  {i}. **{s['zone_id']} – {s['zone_name']}** ({s['date']} · khung `{s['bucket_3h']}` {s['time_range']}){f_str}: Cần bổ sung **`+{s['additional_drivers_needed']} tài xế`** (dự báo `{fmt_int(s['pred_demand_100pct'])}` đơn, hiện có `{fmt_dec(s['baseline_drivers'], 1)}` → cần `{fmt_dec(s['required_drivers'], 1)}` TX)."
                )
            lines.append(
                f"- **Hiệu quả mô phỏng What-If (Top 20% điểm nóng chiếm `{fmt_dec(w8['pareto_top20_nd_share_pct'], 2)}%` thiếu xe):** Kịch bản cơ sở tăng **`+{fmt_int(w8['extra_completed_trips_per_year'])}` chuyến/năm**, doanh thu Be `+{fmt_dec(w8['be_net_rev_bn_vnd'], 2)} tỷ`, lãi ròng `+{fmt_dec(w8['net_contribution_bn_vnd'], 2)} tỷ` (`ROI {fmt_dec(w8['roi_multiple'], 2)}×`) — khuyến nghị kiểm chứng bằng thí nghiệm Switchback trước khi nhân rộng."
            )
            return "\n".join(lines)

        if t == "explain_high_cancellation":
            obs = tool_out["observed_rates"]
            gb = tool_out["global_shap_and_breakpoints"]
            dc = tool_out["driver_cancel_insight"]
            lines = [
                f"**Chẩn đoán nguyên nhân hủy chuyến ({scope}, `n = {fmt_int(tool_out['record_count_20pct'])}` đơn mẫu 20%):**",
                f"- **Hiện trạng tại phạm vi này:** Thiếu xe = `{fmt_dec(obs['ndr_pct'], 2)}%`, Khách hủy (đã có xe) = **`{fmt_dec(obs['rcr_matched_pct'], 2)}%`**, Tài xế hủy = `{fmt_dec(obs['dcr_matched_pct'], 2)}%`, ETA trung vị = `{fmt_dec(obs['median_eta_min'], 2)} phút`.",
                f"- **Tác nhân số 1 — Thời gian chờ đón (TreeSHAP `{fmt_dec(gb['eta_shap_share_pct'], 2)}%`):** {gb['eta_breakpoint']}. Tại phạm vi này có `{fmt_dec(obs['pct_trips_eta_gt_8min'], 2)}%` đơn có ETA > 8 phút (tỷ lệ khách hủy đạt `{fmt_dec(obs['rcr_when_eta_gt_8min_pct'], 2)}%`).",
                f"- **Tác nhân số 2 — Hệ số giá cao điểm (TreeSHAP `{fmt_dec(gb['surge_shap_share_pct'], 2)}%`):** {gb['surge_breakpoint']}. Lưu ý biến nhiễu: {gb['confounding_note']}",
                f"- **Nguyên nhân từ phía tài xế hủy:** Tập trung mạnh ở nhóm cá biệt (Top 10% tài xế chiếm **`{fmt_dec(dc['top10pct_drivers_share_pct'], 2)}%`** tổng hủy tài xế) và cuốc ngắn `≤3km` (`{fmt_dec(dc['short_trip_le3km_dcr_pct'], 2)}%`).",
            ]
            if tool_out.get("rain_shock_zone"):
                rz = tool_out["rain_shock_zone"]
                lines.append(
                    f"- **Cảnh báo mưa ngập cục bộ:** Khu vực này thuộc nhóm sốc mưa mạnh — tỷ lệ thiếu xe nhảy từ `{fmt_dec(rz['ndr_dry_pct'], 1)}%` lên `{fmt_dec(rz['ndr_wet_pct'], 1)}%` (`+{fmt_dec(rz['d_ndr_pp'], 2)} điểm %`) khi có mưa."
                )
            lines.append("- **Đề xuất hành động:** Mở rộng bán kính ghép xe gần để giữ `ETA ≤ 8 phút`, thiết lập trần mềm `Surge ≤ 1,5×` ở khung không mưa/không sự kiện (kiểm chứng A/B), và nhắc nhở nhóm Top 10% tài xế hủy cao.")
            return "\n".join(lines)

        return json.dumps(tool_out, ensure_ascii=False)

    def _call_gemini(self, question: str, tool_out: dict[str, Any]) -> tuple[str | None, str]:
        env_map = load_dotenv_local()
        api_key = os.environ.get("GEMINI_API_KEY") or env_map.get("GEMINI_API_KEY", "")
        model = os.environ.get("GEMINI_MODEL") or env_map.get("GEMINI_MODEL", "gemini-2.5-flash")
        if not api_key:
            return None, "deterministic_no_key"

        prompt = (
            f"Câu hỏi của người dùng:\n{question}\n\n"
            f"Kết quả JSON CHÍNH XÁC từ công cụ nội bộ (chỉ được phép dùng các con số trong JSON này, tuyệt đối không bịa thêm số):\n"
            f"{json.dumps(tool_out, ensure_ascii=False)}"
        )
        payload = {
            "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.1, "maxOutputTokens": 900},
        }
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                cands = body.get("candidates", [])
                if cands:
                    parts = cands[0].get("content", {}).get("parts", [])
                    txt = "".join(p.get("text", "") for p in parts).strip()
                    if txt:
                        return txt, f"gemini:{model}"
        except Exception:
            return None, "deterministic_fallback"
        return None, "deterministic_fallback"

    def ask(self, question: str, use_llm: bool = True) -> dict[str, Any]:
        t0 = time.perf_counter()
        self.load()

        # Step 1: Guardrail pre-check
        refusal = self.check_guardrail(question)
        if refusal is not None:
            return {
                "status": "REFUSED",
                "refusal_code": refusal["refusal_code"],
                "tool_used": "guardrail_policy",
                "engine": "guardrail_deterministic",
                "answer": refusal["message"],
                "evidence": {
                    "source_tables": ["Chính sách Guardrail BG7"],
                    "filter_scope": "Ngoài phạm vi dữ liệu TP.HCM 2024–2025 hoặc vi phạm bảo mật PII",
                    "record_count_20pct": 0,
                    "raw_tool_output": refusal,
                },
                "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1),
            }

        # Step 2: Execute verified Python Tool
        tool_out = self.route_and_execute_tool(question)

        # Step 3: Narrate via Gemini (if enabled & reachable) OR Deterministic Grounded Synthesizer
        answer_text: str | None = None
        engine = "deterministic_grounded"
        if use_llm and tool_out.get("status") == "OK":
            answer_text, engine = self._call_gemini(question, tool_out)
        if not answer_text:
            answer_text = self._synthesize_deterministic(question, tool_out)

        return {
            "status": tool_out.get("status", "OK"),
            "tool_used": tool_out.get("tool", "unknown"),
            "engine": engine,
            "answer": answer_text,
            "evidence": {
                "source_tables": tool_out.get("source_tables", []),
                "filter_scope": tool_out.get("filter_scope", ""),
                "record_count_20pct": tool_out.get("record_count_20pct", 0),
                "raw_tool_output": tool_out,
            },
            "elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1),
        }


# Singleton instance for fast API reuse
_AGENT_SINGLETON: BeDispatchAgent | None = None


def get_agent() -> BeDispatchAgent:
    global _AGENT_SINGLETON
    if _AGENT_SINGLETON is None:
        _AGENT_SINGLETON = BeDispatchAgent()
        _AGENT_SINGLETON.load()
    return _AGENT_SINGLETON
