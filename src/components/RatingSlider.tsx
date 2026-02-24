import { Slider } from "./ui/slider";

interface RatingSliderProps {
    value: number;
    onChange: (value: number) => void;
}

export default function RatingSlider({ value, onChange }: RatingSliderProps) {
    return (
        <div>
            <span className="text-muted-foreground text-sm">
                {value} / 5
            </span>
            <Slider
                id="slider-temperature"
                value={[value]}
                onValueChange={(values) => onChange(values[0])}
                min={1}
                max={5}
                step={1}
            />
        </div>
    );
}