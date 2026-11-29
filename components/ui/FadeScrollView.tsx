import { forwardRef, useState } from "react";
import {
	type LayoutChangeEvent,
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	ScrollView,
	type ScrollViewProps,
	StyleSheet,
	View,
} from "react-native";

export const FADE_DEPTH = 20;

type FadeScrollViewProps = ScrollViewProps & {
	/** The color behind the scroll view; the content fades into it at an edge with more content. */
	fadeColor: string;
};

function clearOf(color: string) {
	return /^#[0-9a-f]{6}$/i.test(color) ? `${color}00` : "transparent";
}

export const FadeScrollView = forwardRef<ScrollView, FadeScrollViewProps>(
	function FadeScrollView(
		{ fadeColor, children, onScroll, onLayout, onContentSizeChange, ...props },
		ref,
	) {
		const sideways = props.horizontal === true;
		const [offset, setOffset] = useState(0);
		const [frame, setFrame] = useState(0);
		const [content, setContent] = useState(0);
		const clear = clearOf(fadeColor);
		const showLead = offset > 0.5;
		const showTrail = offset + frame < content - 0.5;
		const [lead, trail] = sideways
			? [styles.left, styles.right]
			: [styles.top, styles.bottom];
		const [inward, outward] = sideways
			? ["to right", "to left"]
			: ["to bottom", "to top"];

		return (
			<View style={[styles.wrap, props.style]}>
				<ScrollView
					ref={ref}
					{...props}
					style={styles.fill}
					scrollEventThrottle={16}
					onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
						const { x, y } = event.nativeEvent.contentOffset;
						setOffset(sideways ? x : y);
						onScroll?.(event);
					}}
					onLayout={(event: LayoutChangeEvent) => {
						const { width, height } = event.nativeEvent.layout;
						setFrame(sideways ? width : height);
						onLayout?.(event);
					}}
					onContentSizeChange={(width, height) => {
						setContent(sideways ? width : height);
						onContentSizeChange?.(width, height);
					}}
				>
					{children}
				</ScrollView>
				<View
					pointerEvents="none"
					style={[
						lead,
						{
							opacity: showLead ? 1 : 0,
							experimental_backgroundImage: `linear-gradient(${inward}, ${fadeColor}, ${clear})`,
						},
					]}
				/>
				<View
					pointerEvents="none"
					style={[
						trail,
						{
							opacity: showTrail ? 1 : 0,
							experimental_backgroundImage: `linear-gradient(${outward}, ${fadeColor}, ${clear})`,
						},
					]}
				/>
			</View>
		);
	},
);

const styles = StyleSheet.create({
	wrap: { flexGrow: 1, flexShrink: 1 },
	fill: { flexGrow: 1, flexShrink: 1 },
	top: { position: "absolute", top: 0, left: 0, right: 0, height: FADE_DEPTH },
	bottom: { position: "absolute", bottom: 0, left: 0, right: 0, height: FADE_DEPTH },
	left: { position: "absolute", left: 0, top: 0, bottom: 0, width: FADE_DEPTH },
	right: { position: "absolute", right: 0, top: 0, bottom: 0, width: FADE_DEPTH },
});
