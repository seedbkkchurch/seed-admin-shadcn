import {
  css,
  html,
  type CSSResultGroup,
  type LitElement,
  type PropertyValues,
} from "lit";
import { WiredCalendar } from "wired-elements/lib/wired-calendar.js";
import { ellipse } from "wired-elements/lib/wired-lib.js";

// ปฏิทินลายมือ (wired-elements) ในป๊อปอัปปุ่มปฏิทินบนการ์ดหน้าฟีดเฝ้าเดี่ยว
// (ขอเปลี่ยนจากปฏิทินเดิม 2026-12-01) — ต่อยอด <wired-calendar> เพราะตัวเดิม
// วงกลมแดงได้วันเดียว (วันที่เลือก), สัปดาห์เริ่มวันอาทิตย์, ปี ค.ศ. และกด
// วันแล้ววงกลมย้าย สิ่งที่เปลี่ยน:
// - วงกลมแดงลายมือทุกวันที่เฝ้าเดี่ยว (`marked`, yyyy-MM-dd)
// - สัปดาห์เริ่มวันจันทร์ ชื่อเดือนไทย + พ.ศ. ไม่โชว์วันของเดือนอื่น
// - ดูอย่างเดียว: กดวันไม่ได้
// - << >> เลื่อนได้ในช่วง startMonth–endMonth (yyyy-MM) แล้วส่ง event
//   "monthchange" (detail = วันที่ 1 ของเดือน) ให้ React อัปเดตสรุป x/y วัน
// - วัดขนาดจาก offsetWidth/Height — getBoundingClientRect ของตัวเดิมเพี้ยน
//   ตอน Popover กำลังเล่นแอนิเมชันย่อ/ขยาย
// เมธอดที่ override (computeCalendar ฯลฯ) เป็น private ใน .d.ts ของ
// wired-elements แต่ตัวเดิมเรียกผ่าน this จึง override ได้จริง — ล็อกเวอร์ชัน
// 3.0.0-rc.6 ไว้ใน package.json (ไม่มีอัปเดตแล้ว)

const TAG = "devotion-wired-calendar";

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];
const WEEKDAYS_MONDAY_FIRST = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];

type Cell = {
  day: number; // 0 = ช่องว่าง (วันของเดือนอื่น)
  marked: boolean;
  today: boolean;
  selected?: boolean; // ตัวเดิมเขียนค่านี้เอง ไม่ได้ใช้
};

// ส่วนภายในของ WiredCalendar ที่ใช้ (private ใน .d.ts)
interface WiredCalendarInternals extends LitElement {
  seed: number;
  weekdays_short: string[];
  months: string[];
  firstOfMonthDate: Date;
  calendarRefSize: { width: number; height: number };
  tblColWidth: number;
  tblRowHeight: number;
  tblHeadHeight: number;
  monthYear: string;
  weeks: Cell[][];
  computeCellsizes(size: { width: number; height: number }, rows: number): void;
}

const WiredCalendarBase = WiredCalendar as unknown as {
  new (): WiredCalendarInternals;
  readonly styles: CSSResultGroup;
};

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d: Date) => dayKey(d).slice(0, 7);

export class DevotionWiredCalendar extends WiredCalendarBase {
  static properties = {
    marked: { attribute: false },
    startMonth: { attribute: false },
    endMonth: { attribute: false },
  };

  static styles = [
    WiredCalendarBase.styles,
    css`
      :host {
        display: block;
        width: 100%;
        height: 248px;
        --wired-calendar-bg: transparent;
        --wired-calendar-color: currentColor;
        --wired-calendar-selected-color: #ef4444;
      }
      /* ดูอย่างเดียว — ปิด hover/cursor ของตัวเดิม */
      table td:not(.disabled):not(.selected):hover {
        background-color: transparent;
        cursor: default;
      }
      /* คอลัมน์กว้างเท่ากันทุกช่อง (ไม่งั้นช่องที่ไม่มีวงกลมจะหดแคบลง) */
      table {
        table-layout: fixed;
      }
      td.marked {
        position: relative;
      }
      td.today {
        font-weight: 700;
      }
      .mark {
        overflow: visible;
      }
      .mark path {
        stroke: var(--wired-calendar-selected-color, red);
        stroke-width: 2;
        fill: transparent;
      }
      button.nav {
        background: none;
        border: 0;
        padding: 0 4px;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      button.nav:disabled {
        opacity: 0.25;
        cursor: default;
      }
    `,
  ];

  declare marked: string[] | undefined;
  declare startMonth: string | undefined;
  declare endMonth: string | undefined;

  // --- override ส่วนที่ตัวเดิมเรียกภายใน ---

  localizeCalendarHeaders() {
    this.weekdays_short = [...WEEKDAYS_MONDAY_FIRST];
    this.months = [...THAI_MONTHS];
  }

  getCalendarSize() {
    const width = this.offsetWidth;
    const height = this.offsetHeight;
    return {
      width: width > 180 ? width : 320,
      height: height > 180 ? height : 320,
    };
  }

  computeCalendar() {
    const first = this.firstOfMonthDate;
    const year = first.getFullYear();
    const month = first.getMonth();
    this.monthYear = `${this.months[month]} ${year + 543}`;

    const marked = new Set(this.marked ?? []);
    const todayKey = dayKey(new Date());
    const leading = (first.getDay() + 6) % 7; // จันทร์ = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const weekCount = Math.ceil((leading + daysInMonth) / 7);

    this.weeks = Array.from({ length: weekCount }, (_, w) =>
      Array.from({ length: 7 }, (_, i) => {
        const day = w * 7 + i - leading + 1;
        if (day < 1 || day > daysInMonth) {
          return { day: 0, marked: false, today: false };
        }
        const key = dayKey(new Date(year, month, day));
        return { day, marked: marked.has(key), today: key === todayKey };
      }),
    );
    this.computeCellsizes(this.calendarRefSize, weekCount);
  }

  onPrevClick() {
    if (this.canPrev) this.shiftMonth(-1);
  }

  onNextClick() {
    if (this.canNext) this.shiftMonth(1);
  }

  // --- ส่วนของเราเอง ---

  get canPrev() {
    return (
      !this.startMonth || monthKey(this.firstOfMonthDate) > this.startMonth
    );
  }

  get canNext() {
    return !this.endMonth || monthKey(this.firstOfMonthDate) < this.endMonth;
  }

  private shiftMonth(delta: number) {
    const first = this.firstOfMonthDate;
    this.firstOfMonthDate = new Date(
      first.getFullYear(),
      first.getMonth() + delta,
      1,
    );
    this.computeCalendar();
    this.requestUpdate();
    this.dispatchEvent(
      new CustomEvent<Date>("monthchange", { detail: this.firstOfMonthDate }),
    );
  }

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has("marked")) this.computeCalendar();
  }

  protected override firstUpdated() {
    this.setAttribute("role", "group");
  }

  protected override render() {
    const { width, height } = this.calendarRefSize;
    const colWidth = this.tblColWidth;
    const rowHeight = this.tblRowHeight;
    const headHeight = this.tblHeadHeight;

    return html`
      <table
        style="width:${width}px;height:${height}px;border:8px solid transparent"
      >
        <tr class="top-header" style="height:${headHeight}px;">
          <th>
            <button
              class="nav"
              aria-label="เดือนก่อน"
              ?disabled=${!this.canPrev}
              @click=${this.onPrevClick}
            >
              &lt;&lt;
            </button>
          </th>
          <th colspan="5">${this.monthYear}</th>
          <th>
            <button
              class="nav"
              aria-label="เดือนถัดไป"
              ?disabled=${!this.canNext}
              @click=${this.onNextClick}
            >
              &gt;&gt;
            </button>
          </th>
        </tr>
        <tr class="header" style="height:${headHeight}px;">
          ${this.weekdays_short.map(
            (d) => html`<th style="width:${colWidth}px;">${d}</th>`,
          )}
        </tr>
        ${this.weeks.map(
          (week) => html`
            <tr style="height:${rowHeight}px;">
              ${week.map((cell) =>
                cell.marked
                  ? html`<td
                      class="marked ${cell.today ? "today" : ""}"
                      aria-label="${cell.day} เฝ้าเดี่ยวแล้ว"
                    >
                      <div style="line-height:${rowHeight}px;">${cell.day}</div>
                      <div class="overlay">
                        <svg class="mark" data-day=${cell.day}></svg>
                      </div>
                    </td>`
                  : html`<td class=${cell.today ? "today" : ""}>
                      ${cell.day || ""}
                    </td>`,
              )}
            </tr>
          `,
        )}
      </table>
      <div class="overlay"><svg id="svg" class="calendar"></svg></div>
    `;
  }

  protected override updated(changed?: PropertyValues) {
    // ตัวเดิมวาดกรอบลายมือ + เงา แล้วใส่คลาส wired-rendered (โชว์ตัว) —
    // ตัวเดิมเรียก updated() เองแบบไม่มี argument ด้วย (setTimeout ตอนต่อ DOM)
    super.updated(changed as PropertyValues);
    this.shadowRoot
      ?.querySelectorAll<SVGSVGElement>("svg.mark")
      .forEach((svg) => {
        while (svg.lastChild) svg.removeChild(svg.lastChild);
        // วัดจากช่องจริง — วงกลมอยู่กลางช่องพอดี
        const cell = svg.closest("td")!;
        const cellWidth = cell.clientWidth;
        const cellHeight = cell.clientHeight;
        const width = Math.max(cellWidth * 0.92, 20);
        const height = Math.max(Math.min(cellHeight * 0.88, width), 18);
        svg.setAttribute("width", `${cellWidth}`);
        svg.setAttribute("height", `${cellHeight}`);
        // seed ต่างกันทีละวัน — วงกลมแต่ละวงเบี้ยวไม่ซ้ำกันเหมือนวาดมือ
        const seed = this.seed + Number(svg.dataset.day ?? 0);
        ellipse(svg, cellWidth / 2, cellHeight / 2, width, height, seed);
      });
  }
}

if (!customElements.get(TAG)) {
  customElements.define(TAG, DevotionWiredCalendar);
}

declare global {
  interface HTMLElementTagNameMap {
    "devotion-wired-calendar": DevotionWiredCalendar;
  }
}

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "devotion-wired-calendar": DetailedHTMLProps<
        HTMLAttributes<DevotionWiredCalendar>,
        DevotionWiredCalendar
      > & {
        marked?: string[];
        startMonth?: string;
        endMonth?: string;
      };
    }
  }
}
