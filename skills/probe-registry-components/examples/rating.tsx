// Kibo UI's star rating, as its docs show it: five stars, three filled.
import { Rating, RatingButton } from "@/components/kibo-ui/rating";

export default function Example() {
  return (
    <Rating defaultValue={3}>
      {Array.from({ length: 5 }, (_, index) => (
        <RatingButton key={index} />
      ))}
    </Rating>
  );
}
