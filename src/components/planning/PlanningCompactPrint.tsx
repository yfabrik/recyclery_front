import { Box } from "@mui/material";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { dayjs } from "../../services/dateService";
import type {
  CompactDay,
  EmployeeTimeRangeItem,
} from "../../services/planning/printEntries";

// A4 landscape (297 × 210 mm) minus the 7 mm @page margins.
const PAGE_WIDTH_MM = 283;
const PAGE_HEIGHT_MM = 196;
const MM_TO_PX = 96 / 25.4;

export const compactPrintPageStyle = `
  @page {
    size: A4 landscape;
    margin: 7mm;
  }
  html, body {
    margin: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
`;

const dayLabel = (iso: string): string => {
  const label = dayjs(iso).locale("fr").format("dddd D/MM");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** Store name, unless the task name already says it: space is tight on this print. */
const storeSuffix = (line: EmployeeTimeRangeItem): string | null => {
  if (!line.storeName) return null;
  return line.name.toLowerCase().includes(line.storeName.toLowerCase())
    ? null
    : line.storeName;
};

interface PlanningCompactPrintProps {
  contentRef: RefObject<HTMLDivElement | null>;
  days: CompactDay[];
  title: string;
}

/**
 * Print-only weekly planning on a single A4 landscape page: one column per day,
 * one small box per employee with their own hours and tasks.
 * The content is shrunk (CSS zoom) until it fits the page.
 */
export const PlanningCompactPrint = ({
  contentRef,
  days,
  title,
}: PlanningCompactPrintProps) => {
  // Shrink to fit: widen the layout by 1/zoom so it still fills the page width once zoomed.
  const measureRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = measureRef.current;
    const printed = contentRef.current;
    if (!node || !printed) return;
    const pageHeight = PAGE_HEIGHT_MM * MM_TO_PX;
    // Measured under the zoom itself: zoomed text rounds its line heights differently, so
    // scaling an unzoomed height can come out a few pixels short and spill onto a 2nd page.
    const fits = (zoom: number) => {
      node.style.width = `${PAGE_WIDTH_MM / zoom}mm`;
      node.style.zoom = String(zoom);
      return node.getBoundingClientRect().height <= pageHeight;
    };
    // Largest zoom that fits (wider layout wraps less, so height isn't linear in zoom).
    let next = 1;
    if (!fits(1)) {
      let lo = 0.25;
      let hi = 1;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      next = lo;
    }
    node.style.width = "";
    node.style.zoom = "";
    printed.style.width = `${PAGE_WIDTH_MM / next}mm`;
    printed.style.zoom = String(next);
  }, [days, title, contentRef]);

  const content = (
    <>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          borderBottom: "2px solid #333",
          pb: "1.5mm",
          mb: "2mm",
        }}
      >
        <Box sx={{ fontSize: "15px", fontWeight: "bold" }}>Planning de la semaine</Box>
        <Box sx={{ fontSize: "12px" }}>{title}</Box>
      </Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
          gap: "1.5mm",
          alignItems: "start",
        }}
      >
        {days.map((day) => (
          <Box key={day.iso}>
            <Box
              sx={{
                backgroundColor: "#333",
                color: "#fff",
                fontWeight: "bold",
                fontSize: "11px",
                textAlign: "center",
                py: "1mm",
                mb: "1mm",
                borderRadius: "2px",
              }}
            >
              {dayLabel(day.iso)}
              <Box component="span" sx={{ fontWeight: "normal", ml: 0.5 }}>
                ({day.employees.length})
              </Box>
            </Box>
            {day.employees.length === 0 && (
              <Box sx={{ fontSize: "10px", color: "#777", textAlign: "center" }}>—</Box>
            )}
            {day.employees.map((employee) => (
              <Box
                key={employee.employeeId}
                sx={{
                  border: "1px solid #999",
                  borderLeft: "3px solid #333",
                  borderRadius: "2px",
                  px: "1.2mm",
                  py: "0.8mm",
                  mb: "1mm",
                  breakInside: "avoid",
                }}
              >
                <Box sx={{ fontSize: "11px", fontWeight: "bold", lineHeight: 1.2 }}>
                  {employee.employeeName}
                </Box>
                {employee.lines.map((line, index) => {
                  const store = storeSuffix(line);
                  return (
                    <Box key={index} sx={{ fontSize: "10px", lineHeight: 1.25 }}>
                      <Box component="span" sx={{ fontWeight: "bold" }}>
                        {line.start_time}–{line.end_time}
                      </Box>{" "}
                      {line.name}
                      {store && (
                        <Box component="span" sx={{ color: "#666" }}>
                          {" "}
                          ({store})
                        </Box>
                      )}
                    </Box>
                  );
                })}
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    </>
  );

  return (
    // Off-screen wrapper: the printed node itself carries no positioning styles.
    <Box sx={{ position: "absolute", left: -10000, top: 0 }} aria-hidden>
      <Box
        ref={measureRef}
        sx={{ width: `${PAGE_WIDTH_MM}mm`, fontFamily: "Arial, sans-serif" }}
      >
        {content}
      </Box>
      <Box ref={contentRef} sx={{ fontFamily: "Arial, sans-serif", color: "#000" }}>
        {content}
      </Box>
    </Box>
  );
};
