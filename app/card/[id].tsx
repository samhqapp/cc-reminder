import { router, Stack, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { CardForm } from "@/components/card/CardForm";
import { FadeScrollView } from "@/components/ui/FadeScrollView";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { hairline, radius, spacing, type as typeTokens } from "@/constants/Tokens";
import { mapCardToDraft, useCards } from "@/hooks/useCards";
import { deriveReminders } from "@/utils/reminders";
import { blurActiveElementOnWeb } from "@/utils/web";

export default function CardDetailScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const colorScheme = useColorScheme() ?? "light";
	const palette = Colors[colorScheme];
	const { cards, deleteCard, updateCard } = useCards();

	const card = cards.find((item) => item.id === id);

	if (!card) {
		return (
			<FadeScrollView
				fadeColor={palette.background}
				style={{ backgroundColor: palette.background }}
				contentContainerStyle={styles.content}
			>
				<Stack.Screen options={{ title: "Card not found" }} />
				<View
					style={[
						styles.missing,
						{ backgroundColor: palette.surface, borderColor: palette.border },
					]}
				>
					<Text style={[styles.missingTitle, { color: palette.text }]}>
						Card not found
					</Text>
					<Text style={[styles.missingBody, { color: palette.muted }]}>
						It may have been deleted in another screen state.
					</Text>
				</View>
			</FadeScrollView>
		);
	}

	const reminders = deriveReminders([card]);

	return (
		<>
			<Stack.Screen options={{ title: card.name }} />
			<CardForm
				key={card.id}
				title={card.name}
				subtitle={`${reminders.length} renewal reminder${reminders.length === 1 ? "" : "s"} in this card's date window.`}
				initialDraft={mapCardToDraft(card)}
				submitLabel="Save changes"
				onSubmit={async (draft) => {
					const error = await updateCard(card.id, draft);
					if (!error) {
						blurActiveElementOnWeb();
						router.back();
					}
					return error;
				}}
				onDelete={async () => {
					blurActiveElementOnWeb();
					await deleteCard(card.id);
					router.replace("/(tabs)");
				}}
			/>
		</>
	);
}

const styles = StyleSheet.create({
	content: {
		padding: spacing.lg,
	},
	missing: {
		borderWidth: hairline,
		borderRadius: radius.lg,
		padding: spacing.lg,
		gap: spacing.sm,
	},
	missingTitle: {
		...typeTokens.titleLg,
	},
	missingBody: {
		...typeTokens.body,
	},
});
