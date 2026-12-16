import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { useRef } from "react";
import { PlanningCompactPrint } from "./PlanningCompactPrint";
import type {
  CompactDay,
  EmployeeTimeRangeItem,
} from "../../services/planning/printEntries";

const WEEK = [
  "2026-03-02",
  "2026-03-03",
  "2026-03-04",
  "2026-03-05",
  "2026-03-06",
  "2026-03-07",
];

const item = (
  date: string,
  start_time: string,
  end_time: string,
  name: string,
  storeName: string | null = null,
): EmployeeTimeRangeItem => ({ date, start_time, end_time, name, storeName });

const NAMES = [
  "Marie Dupont",
  "Jean Martin",
  "Zoé Bernard",
  "Karim Haddad",
  "Léa Moreau",
  "Paul Girard",
  "Inès Lambert",
  "Hugo Petit",
  "Sara Roux",
  "Tom Faure",
  "Nina Blanc",
  "Omar Diallo",
  "Emma Vidal",
  "Yanis Perrin",
];

const busyWeek: CompactDay[] = WEEK.map((iso, d) => ({
  iso,
  employees: NAMES.slice(0, 10 + ((d * 3) % 5)).map((employeeName, e) => ({
    employeeId: e + 1,
    employeeName,
    lines: [
      item(iso, "09:00", "12:00", "Tri des dons", e % 3 === 0 ? "Nord" : null),
      item(iso, "14:00", "17:30", "Vente Centre", e % 3 === 0 ? "Centre" : null),
      item(iso, "17:30", "18:30", "Rangement du dépôt"),
    ],
  })),
}));

const quietWeek: CompactDay[] = WEEK.map((iso, d) => ({
  iso,
  employees:
    d % 2 === 0
      ? [
          {
            employeeId: 1,
            employeeName: "Marie Dupont",
            lines: [item(iso, "09:00", "12:00", "Vente")],
          },
        ]
      : [],
}));

/** The component prints from an off-screen node; the story pulls it into view. */
function Preview({ days, title }: { days: CompactDay[]; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <Box
      sx={{
        "& > div": { position: "relative !important", left: "0 !important" },
        border: "1px dashed #999",
        width: "fit-content",
      }}
    >
      <PlanningCompactPrint contentRef={ref} days={days} title={title} />
    </Box>
  );
}

const meta = {
  component: PlanningCompactPrint,
  title: "Planning/PlanningCompactPrint",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Print-only weekly planning on one A4 landscape page: one column per day, one box per Employee with their Time ranges. The content is shrunk with CSS zoom until it fits the page. The story shows the print-only nodes in place (the first is the off-screen measuring copy).",
      },
    },
  },
  args: {
    contentRef: { current: null },
    days: quietWeek,
    title: "lundi 2 mars 2026 - dimanche 8 mars 2026",
  },
  argTypes: {
    contentRef: { control: false },
    days: { control: false },
  },
  // The story owns the ref; `contentRef` above only satisfies the prop type.
  render: ({ days, title }) => <Preview days={days} title={title} />,
} satisfies Meta<typeof PlanningCompactPrint>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Ten to fourteen employees a day: dense enough that the zoom has to shrink the layout. */
export const BusyWeek: Story = {
  args: { days: busyWeek },
};

/** Few people: no shrinking, empty days show a dash. */
export const QuietWeek: Story = {
  args: { days: quietWeek },
};
