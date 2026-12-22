import type { ChangeEvent, ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { formatVnPhone, phoneDigits } from "@/utils/phone";

/** `Input` that groups a Vietnamese mobile number while typing ("0901 234 567"). Works with `register()`. */
export function PhoneInput({ onChange, ...props }: ComponentProps<typeof Input>) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const raw = input.value;
    const formatted = formatVnPhone(phoneDigits(raw));

    // Setting the value sends the caret to the end: put it back after the same number of digits.
    let left = raw.slice(0, input.selectionStart ?? raw.length).replace(/[^\d+]/g, "").length;
    let caret = 0;
    while (left > 0 && caret < formatted.length) {
      if (formatted[caret] !== " ") left -= 1;
      caret += 1;
    }
    input.value = formatted;
    input.setSelectionRange(caret, caret);

    onChange?.(event);
  };

  return (
    <Input
      type="tel"
      inputMode="tel"
      placeholder="0901 234 567"
      {...props}
      onChange={handleChange}
    />
  );
}
