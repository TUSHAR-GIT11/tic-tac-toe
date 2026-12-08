import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  View,
  type ScrollViewInstance,
  type ScrollViewProps,
} from 'react-native';

type Measurable = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void
  ) => void;
};

type Frame = { top: number; bottom: number };

type KeyboardScrollViewProps = Omit<ScrollViewProps, 'children'> & {
  children: ReactNode;
  /**
   * Element (usually the submit button) that should stay visible above the
   * keyboard together with the focused input, when both fit on screen.
   */
  revealRef?: RefObject<Measurable | null>;
  /** Gap kept between the revealed content and the top of the keyboard. */
  bottomOffset?: number;
  /** Gap kept above the focused input when the screen has to scroll a lot. */
  topOffset?: number;
};

const measure = (node: Measurable) =>
  new Promise<Frame>((resolve) => {
    node.measureInWindow((_x, y, _width, height) =>
      resolve({ top: y, bottom: y + height })
    );
  });

const SHOW_EVENT =
  Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE_EVENT =
  Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

/**
 * ScrollView that keeps the focused input (and an optional submit button)
 * above the software keyboard, and scrolls back to where it was once the
 * keyboard closes.
 *
 * Android apps are edge-to-edge, so the window no longer resizes for the
 * keyboard. React Native's KeyboardAvoidingView is not used because it
 * compares its parent-relative layout with the keyboard's screen position,
 * which under-pads by the safe-area insets when nested in a SafeAreaView.
 * Here the container and the keyboard are both measured in window
 * coordinates, so the viewport ends exactly at the top of the keyboard.
 */
export function KeyboardScrollView({
  children,
  revealRef,
  bottomOffset = 16,
  topOffset = 16,
  onScroll,
  onLayout,
  scrollEventThrottle = 16,
  keyboardShouldPersistTaps = 'handled',
  ...props
}: KeyboardScrollViewProps) {
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const offsetBeforeKeyboard = useRef(0);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const revealFocusedInput = useCallback(async () => {
    const input = TextInput.State.currentlyFocusedInput();
    const scrollView = scrollRef.current;
    if (!input || !scrollView || keyboardTop.current === null) {
      return;
    }

    const [viewport, field, footer] = await Promise.all([
      measure(scrollView),
      measure(input),
      revealRef?.current ? measure(revealRef.current) : null,
    ]);
    if (keyboardTop.current === null) {
      return;
    }

    const visibleTop = viewport.top + topOffset;
    const visibleBottom =
      Math.min(viewport.bottom, keyboardTop.current) - bottomOffset;

    // Scroll needed for the input alone, and for input + submit button.
    const inputNeeds = field.bottom - visibleBottom;
    const allNeeds = Math.max(field.bottom, footer?.bottom ?? 0) - visibleBottom;
    // Never push the focused input above the visible area.
    const maxScroll = field.top - visibleTop;

    let delta = 0;
    if (allNeeds > 0) {
      delta = Math.max(Math.min(allNeeds, maxScroll), inputNeeds);
    } else if (field.top < visibleTop) {
      delta = field.top - visibleTop;
    }

    if (Math.abs(delta) > 1) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, scrollY.current + delta),
        animated: true,
      });
    }
  }, [bottomOffset, revealRef, topOffset]);

  useEffect(() => {
    let revealTimeout: ReturnType<typeof setTimeout> | undefined;
    let focusWatcher: ReturnType<typeof setInterval> | undefined;
    let lastFocused: unknown = null;

    const reveal = () => {
      clearTimeout(revealTimeout);
      // Let the new bottom inset lay out before measuring.
      revealTimeout = setTimeout(() => void revealFocusedInput(), 60);
    };

    const show = Keyboard.addListener(SHOW_EVENT, (event) => {
      if (keyboardTop.current === null) {
        offsetBeforeKeyboard.current = scrollY.current;
      }
      const top = event.endCoordinates.screenY;
      keyboardTop.current = top;
      lastFocused = TextInput.State.currentlyFocusedInput();

      // The container's own frame does not change with its padding, so this
      // measurement is stable across repeated keyboard events.
      containerRef.current?.measureInWindow((_x, y, _width, height) => {
        if (keyboardTop.current !== null) {
          setKeyboardInset(Math.max(0, y + height - top));
        }
        reveal();
      });

      // Moving to another field keeps the keyboard open, so no new keyboard
      // event fires; watch for focus changes while it is visible.
      clearInterval(focusWatcher);
      focusWatcher = setInterval(() => {
        const focused = TextInput.State.currentlyFocusedInput();
        if (focused && focused !== lastFocused) {
          lastFocused = focused;
          reveal();
        }
      }, 150);
    });

    const hide = Keyboard.addListener(HIDE_EVENT, () => {
      keyboardTop.current = null;
      lastFocused = null;
      clearTimeout(revealTimeout);
      clearInterval(focusWatcher);
      setKeyboardInset(0);
      scrollRef.current?.scrollTo({
        y: offsetBeforeKeyboard.current,
        animated: true,
      });
    });

    return () => {
      clearTimeout(revealTimeout);
      clearInterval(focusWatcher);
      show.remove();
      hide.remove();
    };
  }, [revealFocusedInput]);

  return (
    <View
      ref={containerRef}
      style={{ flex: 1, paddingBottom: keyboardInset }}
    >
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        scrollEventThrottle={scrollEventThrottle}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
          onScroll?.(event);
        }}
        onLayout={(event) => {
          // Fires when the keyboard inset shrinks the viewport.
          void revealFocusedInput();
          onLayout?.(event);
        }}
        {...props}
      >
        {children}
      </ScrollView>
    </View>
  );
}
