import { Topbar } from "@/components/shell/topbar";
import { NotInBuild } from "@/components/shell/empty";
export default function Page() { return <><Topbar title="Sequences" /><NotInBuild title="Sequences aren’t connected yet" body="Email sequencing needs a connected mailbox and a sending provider, which this build doesn’t include. Build a list of prospects now and export it to your sending tool." links={[{ href: "/lists", label: "Go to lists" }, { href: "/settings", label: "Data sources" }]} /></>; }
