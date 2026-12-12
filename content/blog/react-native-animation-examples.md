---
title: "React Native Animation: 8 Examples With Reanimated"
description: "8 React Native animation examples with Reanimated 4: press scale, enter and exit, switch, swipe, counter, shake, progress bar and list reorder, with code."
publishedAt: 2026-12-12
tags: reactnative, animation, expo, typescript
product: native
draft: false
devto: https://dev.to/saurra3h/react-native-animation-8-examples-with-reanimated-3nma
medium: https://saurra3h.medium.com/react-native-animation-8-examples-with-reanimated-03226a752de1
---

Most React Native animation tutorials stop at a fading box. Real apps need a button that gives under your thumb, a card you can fling away, a field that shakes on a bad password.

This post is 8 React Native animation examples with Reanimated 4 and Gesture Handler 3. Each one is short, runs on the UI thread, and respects the system reduced motion setting. If you are still picking a library, read [the best React Native animation libraries in 2027](https://beui.dev/blog/best-react-native-animation-libraries-2027) first. This one assumes Reanimated.

## Setup for these React Native Reanimated examples

Reanimated 4 runs on the New Architecture and needs `react-native-worklets`. In Expo:

```bash
npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler
```

Wrap the app once in `GestureHandlerRootView` (only example 4 needs it, but it costs nothing):

```tsx title="app/_layout.tsx"
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack />
    </GestureHandlerRootView>
  );
}
```

One note on reduced motion. `withTiming`, `withSpring` and layout animations default to `ReduceMotion.System`: when the user turns on Reduce Motion, they jump straight to the end value. Where a jump is not enough (a shake, a press bounce), the examples check `useReducedMotion()` and skip the movement.

## 1. Press scale on a button

The smallest animation that makes an app feel native. Scale down on press in, spring back on press out.

```tsx title="press-scale.tsx"
import type { ReactNode } from "react";
import { Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESS = { stiffness: 600, damping: 32 };

export function PressScale({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => {
        if (!reduceMotion) scale.value = withSpring(0.96, PRESS);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, PRESS);
      }}
      style={style}
    >
      {children}
    </AnimatedPressable>
  );
}
```

Keep the scale between 0.95 and 0.98. Smaller than that looks like a bug. Ready made: [beUI Native Button](https://beui.dev/react-native/button), with spring press, icons and a stateful loading variant.

## 2. Fade and slide in with entering and exiting

Layout animations are the shortest path to enter and exit motion. Put `entering` and `exiting` on an `Animated.View` and mount or unmount it.

```tsx title="banner.tsx"
import { useState } from "react";
import { Pressable, Text } from "react-native";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";

export function Banner() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen((o) => !o)}>
        <Text>{open ? "Hide" : "Show"} banner</Text>
      </Pressable>
      {open && (
        <Animated.View
          entering={FadeInDown.duration(220)}
          exiting={FadeOutUp.duration(160)}
          style={{ padding: 12, borderRadius: 16, borderWidth: 1, borderColor: "#e4e4e7" }}
        >
          <Text>Saved to your library</Text>
        </Animated.View>
      )}
    </>
  );
}
```

The exit is shorter than the entrance on purpose. People wait for things to arrive, not to leave. Ready made: [beUI Native Toast](https://beui.dev/react-native/toast), pill toasts that stack and swipe away.

## 3. A spring toggle switch

One shared value from 0 to 1 drives both the thumb position and the track color.

```tsx title="toggle.tsx"
import { useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const TRACK = 52;
const THUMB = 24;
const PAD = 4;
const TRAVEL = TRACK - THUMB - PAD * 2;

export function Toggle({
  value,
  onValueChange,
  label,
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label: string;
}) {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, {
      stiffness: 500,
      damping: 35,
      overshootClamping: true,
    });
  }, [value, progress]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], ["#d4d4d8", "#16a34a"]),
  }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * TRAVEL }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: TRACK, height: THUMB + PAD * 2, borderRadius: 999, padding: PAD },
  thumb: { width: THUMB, height: THUMB, borderRadius: 999, backgroundColor: "#fff" },
});
```

`overshootClamping` stops the thumb from bouncing past the track edge. Ready made: [beUI Native Switch](https://beui.dev/react-native/switch), with a heavier thumb that squishes on press.

## 4. Swipe to dismiss with Gesture Handler

Gesture Handler 3 replaces the `Gesture.Pan()` builder with hooks. `usePanGesture` takes a config object, and the Worklets Babel plugin turns its inline callbacks into worklets, so they run on the UI thread.

```tsx title="swipe-card.tsx"
import type { ReactNode } from "react";
import { Dimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const WIDTH = Dimensions.get("window").width;

export function SwipeCard({ children, onDismiss }: { children: ReactNode; onDismiss: () => void }) {
  const x = useSharedValue(0);

  const pan = usePanGesture({
    // Horizontal drags claim the card; vertical drags keep scrolling the screen.
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      x.value = e.translationX;
    },
    onDeactivate: (e) => {
      const far = Math.abs(x.value) > WIDTH * 0.35;
      const flick = Math.abs(e.velocityX) > 900;
      if (!e.canceled && (far || flick)) {
        const dir = Math.sign(e.velocityX || x.value);
        x.value = withTiming(dir * WIDTH, { duration: 200 }, (finished) => {
          if (finished) scheduleOnRN(onDismiss);
        });
      } else {
        x.value = withSpring(0, { stiffness: 400, damping: 40 });
      }
    },
  });

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(x.value), [0, WIDTH], [1, 0.4]),
    transform: [{ translateX: x.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityActions={[{ name: "dismiss", label: "Dismiss" }]}
        onAccessibilityAction={() => onDismiss()}
        style={style}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
```

The accessibility action matters: screen reader users can't swipe. The drag itself follows the finger, which is fine under reduced motion. Ready made: [beUI Native Swipeable List](https://beui.dev/react-native/swipeable-list), rows that reveal actions on both sides.

## 5. An animated number counter

React Native `Text` can't take animated children, so the usual trick is a read only `TextInput` whose `text` prop is driven from the UI thread.

```tsx title="counter.tsx"
import { useEffect } from "react";
import { TextInput, type TextInputProps } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export function Counter({ value }: { value: number }) {
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withTiming(value, { duration: 800, easing: Easing.out(Easing.cubic) });
  }, [value, shown]);

  const animatedProps = useAnimatedProps(() => {
    const text = String(Math.round(shown.value));
    return { text, defaultValue: text } as TextInputProps;
  });

  return (
    <AnimatedTextInput
      editable={false}
      accessibilityLabel={String(value)}
      animatedProps={animatedProps}
      style={{ fontSize: 40, fontWeight: "600", fontVariant: ["tabular-nums"] }}
    />
  );
}
```

`tabular-nums` keeps every digit the same width, so the number doesn't jitter while it counts. Ready made: [beUI Native Number](https://beui.dev/react-native/number), with a rolling digit ticker and a count up.

## 6. A shake on error

A short horizontal shake says "wrong" faster than any message. Bump `attempt` each time validation fails so a second error shakes again.

```tsx title="use-shake.ts"
import { useEffect } from "react";
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export function useShake(attempt: number) {
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);

  useEffect(() => {
    if (attempt === 0 || reduceMotion) return;
    x.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withRepeat(withTiming(8, { duration: 100 }), 3, true),
      withTiming(0, { duration: 50 }),
    );
  }, [attempt, reduceMotion, x]);

  return useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
}
```

Spread the returned style onto the field's `Animated.View`. With reduced motion on, the red border and the error text carry the message. Ready made: [beUI Native Input](https://beui.dev/react-native/input), with the shake, a focus ring and a success check.

## 7. A progress bar

Animate `transform`, not `width`. A full width fill slides in from the left inside a track with `overflow: hidden`, so the rounded corners never stretch.

```tsx title="progress-bar.tsx"
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export function ProgressBar({ value }: { value: number }) {
  const clamped = Math.min(1, Math.max(0, value));
  const width = useSharedValue(0);
  const progress = useSharedValue(clamped);

  useEffect(() => {
    progress.value = withTiming(clamped, { duration: 300, easing: Easing.out(Easing.cubic) });
  }, [clamped, progress]);

  const fill = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value - 1) * width.value }],
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      onLayout={(e) => {
        width.value = e.nativeEvent.layout.width;
      }}
      style={{ height: 8, borderRadius: 999, overflow: "hidden", backgroundColor: "#e4e4e7" }}
    >
      <Animated.View
        style={[{ height: "100%", borderRadius: 999, backgroundColor: "#16a34a" }, fill]}
      />
    </View>
  );
}
```

beUI Native has no plain progress bar. For indeterminate waits, [beUI Native Loader](https://beui.dev/react-native/loader) has 17 indicators from one `size` prop.

## 8. List reorder with a layout transition

Add `layout` to each row and Reanimated animates rows to their new position when the order changes. Pair it with `entering` and `exiting` for adds and removes.

```tsx title="sorted-list.tsx"
import { useState } from "react";
import { Pressable, Text } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

const ITEMS = [
  { id: "1", name: "Design review" },
  { id: "2", name: "Ship build" },
  { id: "3", name: "Answer support" },
];

export function SortedList() {
  const [items, setItems] = useState(ITEMS);
  const [asc, setAsc] = useState(true);

  const sort = () => {
    const next = !asc;
    setAsc(next);
    setItems((list) =>
      [...list].sort((a, b) => (next ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name))),
    );
  };

  return (
    <>
      <Pressable accessibilityRole="button" onPress={sort}>
        <Text>Sort {asc ? "Z to A" : "A to Z"}</Text>
      </Pressable>
      {items.map((item) => (
        <Animated.View
          key={item.id}
          layout={LinearTransition.duration(220).easing(Easing.out(Easing.cubic))}
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(140)}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Removes this item"
            onPress={() => setItems((list) => list.filter((i) => i.id !== item.id))}
          >
            <Text>{item.name}</Text>
          </Pressable>
        </Animated.View>
      ))}
    </>
  );
}
```

Stable keys are what make this work: the row keeps its identity, so Reanimated knows where it moved from. In an `Animated.FlatList`, pass the transition as `itemLayoutAnimation` instead. Ready made: [beUI Native Multi Select](https://beui.dev/react-native/multi-select), where picked options become chips that shrink away and spring into new places.

## Which React Native animation should you start with?

Start with the press scale and the enter and exit. They touch every screen and take ten minutes. Add the gesture and layout examples once the basics feel right. A few rules carry across all 8:

- Animate `transform` and `opacity`. Width, height and margins run layout on every frame.
- Keep UI motion under about 300 ms, and exits faster than entrances.
- Let reduced motion skip movement, but keep the state change visible.
- Give every gesture an accessible alternative.

## FAQ

### Is Reanimated better than the built in Animated API?

For gestures and anything interactive, yes. Reanimated runs animations and gesture callbacks on the UI thread as worklets, so they stay smooth when JavaScript is busy. The built in `Animated` API with `useNativeDriver` covers simple transform and opacity loops.

### Does Reanimated 4 work in Expo Go?

Expo Go bundles Reanimated, so you can try these without a development build. Install the packages with `npx expo install` so the versions match your Expo SDK.

### How do I respect reduced motion in React Native?

Reanimated animations default to `ReduceMotion.System`, which jumps to the end value when the setting is on. For effects that only move (a shake, a bounce), check `useReducedMotion()` and skip them.

## Takeaway

Good React Native animation is a handful of patterns: a shared value, a spring or a timing curve, and a style that reads it. Get those 8 right and most screens are covered.

If you'd rather install than build, beUI Native ships these patterns as copy paste components on Reanimated, Gesture Handler and Uniwind. Follow the [setup guide](https://beui.dev/docs/native-setup), browse [beUI Native](https://beui.dev/react-native), then add one:

```bash
npx beui-native add switch
```
