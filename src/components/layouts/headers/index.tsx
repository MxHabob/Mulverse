import { ModeToggle } from "@/components/mode-toggle";

export function Headers() {
  return (
    <header className="relative flex items-center justify-between p-4 z-1000 bg-transparent uppercase font-sans">
      <a href="/" className="text-2xl font-bold">Mulverse</a>
      <ModeToggle/>
      <div className="">
        <span>By </span>
        <a href="#">Mohamed</a>
      </div>
    </header>
  );
}
