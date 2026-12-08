---
title: "How to Build an OTP Input in React Native (With Code)"
description: "Build a React Native OTP input with one hidden TextInput: SMS autofill on iOS and Android, paste, an animated caret, error shake and screen reader support."
publishedAt: 2026-12-08
tags: reactnative, expo, accessibility, typescript
product: native
draft: false
devto: https://dev.to/saurra3h/how-to-build-an-otp-input-in-react-native-with-code-1a4c
medium: https://saurra3h.medium.com/how-to-build-an-otp-input-in-react-native-with-code-f13043ccccec
---

A React Native OTP input is six boxes for a verification code. Should take ten minutes.

Then the code arrives by SMS and iOS offers to fill it, and only the first box gets a digit. Paste does the same. Backspace on an empty box goes nowhere.

This post builds a React Native OTP input that handles autofill, paste and screen readers, with a blinking caret, a focus ring and an error shake in Reanimated. Then it shows a ready-made one you can install.

## One input per digit or one hidden input?

There are two ways to build a React Native OTP input.

**One `TextInput` per digit.** Six fields, and you move focus by hand: forward on type, back on backspace. Every edge case is yours. When iOS autofills a code or the user pastes one, the whole string lands in whichever box has focus, so you have to catch it there and spread it across the others. Screen readers see six unlabeled fields.

**One hidden `TextInput` over drawn cells.** A single real field holds the whole code. The boxes are plain views that draw what it holds. Autofill and paste just work, because the OS is filling one field. Backspace deletes the last digit like in any field. Screen readers see one field with one label.

The single input wins. It's less code and the platform does the hard parts.

## Which TextInput props does an OTP field need?

These are the props that matter, all from the [TextInput docs](https://reactnative.dev/docs/textinput):

- `textContentType="oneTimeCode"` (iOS) tells the system the field takes a one-time code, so the keyboard can suggest a code from Messages.
- `autoComplete="sms-otp"` on Android hints the autofill service that this is an SMS code. On iOS, use `autoComplete="one-time-code"`.
- `keyboardType="number-pad"` opens a digits-only keyboard.
- `maxLength={6}` caps the length natively, which the docs recommend over trimming in JS to avoid flicker.
- `caretHidden` hides the native caret, since you draw your own.

One more catch: iOS skips views below 0.01 opacity when it hit-tests. If you hide the field with `opacity: 0`, tapping the boxes never opens the keyboard. Use `0.011` and a transparent text color.

## Build the React Native OTP input

You need React Native and Reanimated. In Expo:

```bash
npx expo install react-native-reanimated react-native-worklets
```

First, a cell. It draws one digit, a focus ring that fades in on the active cell, and a blinking caret when that cell is empty. Colors and ring are animated with opacity only.

```tsx title="otp-cell.tsx"
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

type CellProps = {
  char: string;
  active: boolean;
  invalid: boolean;
  reduceMotion: boolean;
};

export function OtpCell({ char, active, invalid, reduceMotion }: CellProps) {
  const ring = useSharedValue(0);
  const caret = useSharedValue(1);

  useEffect(() => {
    const target = active ? 1 : 0;
    ring.value = reduceMotion ? target : withTiming(target, { duration: 150 });
  }, [active, reduceMotion, ring]);

  useEffect(() => {
    if (!active || char || reduceMotion) {
      cancelAnimation(caret);
      caret.value = 1;
      return;
    }
    // On for 500ms, off for 500ms, forever.
    caret.value = withRepeat(
      withSequence(
        withDelay(500, withTiming(0, { duration: 0 })),
        withDelay(500, withTiming(1, { duration: 0 })),
      ),
      -1,
    );
    return () => cancelAnimation(caret);
  }, [active, char, reduceMotion, caret]);

  const ringStyle = useAnimatedStyle(() => ({ opacity: ring.value }));
  const caretStyle = useAnimatedStyle(() => ({ opacity: caret.value }));

  return (
    <View
      style={[
        styles.cell,
        { borderColor: invalid ? "#dc2626" : char ? "#a1a1aa" : "#e4e4e7" },
      ]}
    >
      <Animated.View style={[styles.ring, ringStyle]} />
      {char ? <Text style={styles.digit}>{char}</Text> : null}
      {active && !char ? (
        <Animated.View style={[styles.caret, caretStyle]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#18181b",
  },
  digit: {
    fontSize: 22,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  caret: { width: 2, height: 24, backgroundColor: "#18181b" },
});
```

Now the field. One `TextInput` sits on top of the row, holds the code, and owns focus, paste and autofill. The cells only draw.

```tsx title="otp-field.tsx"
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { OtpCell } from "./otp-cell";

const LENGTH = 6;
const SHAKE = [-6, 6, -4, 4, -2, 0];

type OtpFieldProps = {
  error?: string;
  onChange?: (code: string) => void;
  onComplete: (code: string) => void;
};

export function OtpField({ error, onChange, onComplete }: OtpFieldProps) {
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (!error) return;
    AccessibilityInfo.announceForAccessibility(error);
    if (reduceMotion) return;
    shakeX.value = withSequence(
      ...SHAKE.map((x) => withTiming(x, { duration: 50 })),
    );
  }, [error, reduceMotion, shakeX]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  function handleChange(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, LENGTH);
    if (next === code) return;
    setCode(next);
    onChange?.(next);
    if (next.length === LENGTH) onComplete(next);
  }

  const active = Math.min(code.length, LENGTH - 1);

  return (
    <View style={styles.root}>
      <View>
        <Animated.View
          style={[styles.row, shakeStyle]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {Array.from({ length: LENGTH }, (_, index) => (
            <OtpCell
              key={index}
              char={code[index] ?? ""}
              active={focused && index === active}
              invalid={Boolean(error)}
              reduceMotion={reduceMotion}
            />
          ))}
        </Animated.View>
        <TextInput
          value={code}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={LENGTH}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"}
          caretHidden
          selection={{ start: code.length, end: code.length }}
          accessibilityLabel="Verification code"
          accessibilityHint={error ?? `Enter the ${LENGTH} digit code`}
          style={styles.input}
        />
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "flex-start", gap: 8 },
  row: { flexDirection: "row", gap: 8 },
  input: {
    ...StyleSheet.absoluteFill,
    // Below 0.01, iOS ignores taps on the field.
    opacity: 0.011,
    color: "transparent",
  },
  error: { color: "#dc2626", fontSize: 14 },
});
```

Use it from a screen that verifies the code and clears the error when the user types again:

```tsx title="verify-screen.tsx"
const [error, setError] = useState<string>();

<OtpField
  error={error}
  onChange={() => setError(undefined)}
  onComplete={async (code) => {
    const ok = await verifyCode(code);
    if (!ok) setError("Wrong code, try again.");
  }}
/>
```

## What each part does

- **Sanitize on change.** `handleChange` strips anything that isn't a digit before it reaches state. Note that `maxLength` counts raw characters, so if your codes get pasted with a space (`123 456`), drop `maxLength` and let the `slice` do the capping.
- **Caret pinned to the end.** `selection` keeps the native cursor after the last digit, so typing always appends and backspace always deletes the last one.
- **Active cell during render.** `active` is computed from `code.length` while rendering, not in an effect, so the right cell lights up on the first frame.
- **Shake on error.** A short `withSequence` of `translateX` steps. It runs on the UI thread and skips entirely when reduced motion is on.
- **Reduced motion.** `useReducedMotion` from Reanimated reads the system setting. With it on, the ring switches without fading, the caret stays solid and nothing shakes.

## How do you make an OTP input accessible?

The drawn cells are hidden from screen readers with `accessibilityElementsHidden` (iOS) and `importantForAccessibility="no-hide-descendants"` (Android). What's left is one real text field with a label, a hint, and its value, which VoiceOver and TalkBack read as the user types.

Errors are announced two ways: `AccessibilityInfo.announceForAccessibility` speaks the message when it appears, and the error text sits in a polite live region for Android. The error also becomes the field's hint, so it's read again when focus returns.

## A ready-made OTP input for React Native

If you'd rather not maintain this, beUI Native has an [OTP input](https://beui.dev/react-native/otp-input) built on the same single hidden field pattern.

```bash
npx beui-native add otp-input
```

```tsx title="verify-screen.tsx"
import { OTPInput } from "../src/components/otp-input";

<OTPInput
  label="Verification code"
  hint="We sent a code to your phone."
  errorMessage="Wrong code, try again."
  successMessage="Verified."
  value={code}
  status={status}
  onChangeText={setCode}
  onComplete={verify}
/>
```

What it does, from its source:

- Each digit rolls up into its slot, and a deleted digit rolls out upward. `length` sets the slot count (6 by default) and `mask` shows dots instead of digits.
- The active slot shows a blinking caret and a stronger border, and slot borders fade between empty, filled, active, error and success colors.
- `status="error"` shakes the slots and turns them red. `status="success"` turns them green and draws a check beside them. Each status message is announced to screen readers.
- It handles paste and SMS autofill (`oneTimeCode` on iOS, `sms-otp` on Android) and only accepts digits.
- Controlled with `value` and `onChangeText`, or uncontrolled with `defaultValue`. `blurOnComplete` dismisses the keyboard once the last slot fills.
- Reduced motion, or `disableAnimation`, makes every change instant and keeps the caret solid.

The CLI writes the component to `src/components/otp-input` with the shared hooks it needs, so adjust the import path to where your screen lives. The [setup guide](https://beui.dev/docs/native-setup) covers Uniwind and the theme tokens it uses.

If your flow uses an in-app number pad instead of the system keyboard (a PIN screen, say), the [Keypad](https://beui.dev/react-native/keypad) component has a `pin` layout with letters under the digits, and a `circle` variant for round passcode keys. It sends each key to `onKeyPress`, so you append digits to your own state.

## FAQ

### How do I enable SMS autofill for an OTP input in React Native?

Set `textContentType="oneTimeCode"` for iOS and `autoComplete="sms-otp"` for Android on a single `TextInput`. Autofill fills one field, so a single hidden input over drawn cells takes the whole code.

### Why does paste only fill the first box of my OTP input?

Because each box is its own `TextInput` and the pasted string goes to the focused one. Switch to one hidden field that holds the full code and draw the boxes from its value.

### How do I hide the TextInput in an OTP field without breaking taps?

Don't use `opacity: 0`. iOS ignores views below 0.01 opacity when hit-testing, so use `opacity: 0.011` with `color: "transparent"` and `caretHidden`.

## Takeaway

One real field, drawn cells, and the right content type props. That gets you autofill, paste and screen reader support for free, and the animation is just a few shared values on top.

Browse more components at [beui.dev/react-native](https://beui.dev/react-native), or install the OTP input:

```bash
npx beui-native add otp-input
```
