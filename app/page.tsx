import Link from "next/link";

export default function Home() {
  return (
    <div className="wrap stage">
      <h1>Run the lab yourself, one step at a time</h1>
      <p>LabSide turns your teacher’s handout into a bench guide.</p>
      <Link className="button" href="/lab">Try a sample lab</Link>
    </div>
  );
}
