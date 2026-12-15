// Dev stand-in for shadcn's IconPlaceholder. `shadcn add` replaces each
// placeholder with the host's icon library and drops this import, so only the
// Lucide names used by registry source need to resolve here.
import * as React from "react";
import {
  AngryIcon,
  CheckIcon,
  ChevronLeftIcon,
  CircleAlertIcon,
  FrownIcon,
  LaughIcon,
  LoaderCircleIcon,
  MehIcon,
  SmileIcon,
  StarIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  type LucideProps,
} from "lucide-react";

const icons = {
  AngryIcon,
  CheckIcon,
  ChevronLeftIcon,
  CircleAlertIcon,
  FrownIcon,
  LaughIcon,
  LoaderCircleIcon,
  MehIcon,
  SmileIcon,
  StarIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} satisfies Record<string, React.ComponentType<LucideProps>>;

type IconPlaceholderProps = LucideProps & {
  lucide: keyof typeof icons;
  tabler: string;
  hugeicons: string;
  phosphor: string;
  remixicon: string;
};

const otherLibraries = ["tabler", "hugeicons", "phosphor", "remixicon"];

function IconPlaceholder({ lucide, ...props }: IconPlaceholderProps) {
  const Icon = icons[lucide];
  const iconProps = Object.fromEntries(
    Object.entries(props).filter(([key]) => !otherLibraries.includes(key)),
  );
  return <Icon {...iconProps} />;
}

export { IconPlaceholder };
