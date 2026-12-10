
import TaskBoard from "@/components/tasks/task-board";

export default function TasksPage() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return <TaskBoard today={today} />;
}
