import { Topbar } from "@/components/shell/topbar";
import { NotInBuild } from "@/components/shell/empty";
export default function Page() { return <><Topbar title="Tasks" /><NotInBuild title="Tasks aren’t set up yet" body="Task reminders aren’t part of this build. Track follow-ups for now with a CRM stage and notes on each saved contact." links={[{ href: "/people?tab=saved", label: "Saved contacts" }]} /></>; }
