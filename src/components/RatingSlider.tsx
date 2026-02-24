import { useState } from "react";
import { Slider } from "./ui/slider";

export default function RatingSlider() {
    const [value, setValue] = useState([3]);
    return (
        <div>
            <span className="text-muted-foreground text-sm">
                {value.join(", ")} / 5
            </span>
            <Slider
                id="slider-temperature"
                value={value}
                onValueChange={setValue}
                min={1}
                max={5}
                step={1}
                />
        </div>
    );
}