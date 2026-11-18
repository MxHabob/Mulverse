import type { universes } from "@mulverse/content/universes";
import { ArrowUpRight } from "lucide-react";
import * as React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { SegmentedControlOption } from "@/components/ui/segmented-control";
import { m } from "@/lib/paraglide/messages.js";
import { useLocale } from "@/lib/providers/locale-provider";

type UniverseItem = (typeof universes)[number];
type SourceFilter = UniverseItem["source"] | "all";

type WorldListProps = {
  items: typeof universes;
};

function getSourceLabel(source: UniverseItem["source"]) {
  switch (source) {
    case "depicted":
      return m.lab_source_depicted();
    case "referenced":
      return m.lab_source_referenced();
    case "travel-sequence":
      return m.lab_source_travel_sequence();
  }
}

export function WorldList({ items }: WorldListProps) {
  useLocale();

  const [selectedSource, setSelectedSource] = React.useState<SourceFilter>("all");
  const [activeSlug, setActiveSlug] = React.useState(items[0]?.slug ?? "");
  const sources = [...new Set(items.map((world) => world.source))];
  const filters: SegmentedControlOption<SourceFilter>[] = [
    { value: "all", label: m.lab_filter_all(), count: items.length },
    ...sources.map((source) => ({
      value: source,
      label: getSourceLabel(source),
      count: items.filter((world) => world.source === source).length,
    })),
  ];
  const visibleItems = items
    .map((world, index) => ({ world, index }))
    .filter(({ world }) => selectedSource === "all" || world.source === selectedSource);

  const selectSource = (source: SourceFilter) => {
    setSelectedSource(source);
    const firstWorld = items.find((world) => source === "all" || world.source === source);
    if (firstWorld) setActiveSlug(firstWorld.slug);
  };

  return (
    <section className="lab-world-list" aria-label={m.lab_world_archive()}>
      <SegmentedControl
        label={m.lab_filter_by_source()}
        className="lab-world-list__filters"
        options={filters}
        value={selectedSource}
        onValueChange={selectSource}
      />

      <ScrollArea className="lab-world-list__scroll-area" label="World archive list">
        <ul aria-label={m.lab_worlds_count({ count: visibleItems.length })}>
          {visibleItems.map(({ world, index }) => (
            <li key={`${world.slug}-${index}`}>
              <button
                className="lab-world-list__row"
                type="button"
                aria-pressed={activeSlug === world.slug}
                onMouseEnter={() => setActiveSlug(world.slug)}
                onFocus={() => setActiveSlug(world.slug)}
                onClick={() => setActiveSlug(world.slug)}
              >
                <span className="lab-world-list__number">
                  {m.lab_world_number({ number: String(index + 1).padStart(3, "0") })}
                </span>
                <span className="lab-world-list__year">{m.lab_multiverse()}</span>
                <span className="lab-world-list__title">{world.title}</span>
                <span className="lab-world-list__source">
                  {m.lab_reality()} <span>·</span> {getSourceLabel(world.source)}
                </span>
                <span className="lab-world-list__action" aria-hidden="true">
                  <ArrowUpRight />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </section>
  );
}
