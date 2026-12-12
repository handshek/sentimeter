// A five-point answer scale, the shape a feedback widget would use.
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default function Example() {
  return (
    <ToggleGroup variant="outline" defaultValue={["okay"]} aria-label="Rating">
      <ToggleGroupItem value="awful">Awful</ToggleGroupItem>
      <ToggleGroupItem value="poor">Poor</ToggleGroupItem>
      <ToggleGroupItem value="okay">Okay</ToggleGroupItem>
      <ToggleGroupItem value="good">Good</ToggleGroupItem>
      <ToggleGroupItem value="great">Great</ToggleGroupItem>
    </ToggleGroup>
  );
}
