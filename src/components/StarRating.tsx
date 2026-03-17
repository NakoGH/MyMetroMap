import { useId, useState } from "react";
import { Input } from "./ui/input";
import { IoMdStar  } from "react-icons/io";

interface StarRatingProps {
    value: number;
    onChange: (value: number) => void;
}

const StarRating = ({ value, onChange }: StarRatingProps) => {
  const ratingGroupName = useId();
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div className="flex justify-items-center align-middle">
      {[...Array(5)].map((_, index) => {
        const ratingValue = index + 1;

        return (
          <label key={ratingValue}>
            <Input
                type="radio"
                name={ratingGroupName}
                className="hidden"
                value={ratingValue}
                checked={value === ratingValue}
                onChange={() => onChange(ratingValue)}
            />
            <IoMdStar 
                className="star"
                size={50}
                color={ratingValue <= (hover ?? value) ? "#000000" : "#e4e5e9"}
                onMouseEnter={() => setHover(ratingValue)}
                onMouseLeave={() => setHover(null)}
            />
          </label>
        );
      })}
    </div>
  );
};

export default StarRating;
