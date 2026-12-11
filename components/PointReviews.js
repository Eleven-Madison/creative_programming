import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { maxCommentLength } from '../services/communityData.mjs';
import { colors, radii, sizes, spacing, typography } from '../theme';

export default function PointReviews({ pointId, reviews, visible = true }) {
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const busy = useRef(false);
  const submission = useRef(null);
  if (!visible) return null;

  const comments = reviews.forPoint(pointId);
  const sharing = reviews.canShare(pointId);
  const canPost = Boolean(draft.trim()) && !posting && !reviews.loading;

  async function submit() {
    if (busy.current || !canPost) return;
    busy.current = true;
    setPosting(true);
    setFeedback(null);
    try {
      if (!submission.current) {
        const createdAt = Date.now();
        submission.current = { id: createdAt + '-' + Math.random().toString(36).slice(2), createdAt };
      }
      await reviews.post(pointId, draft, submission.current);
      submission.current = null;
      Keyboard.dismiss();
      setDraft('');
      setFeedback({ text: sharing ? 'Comment shared.' : 'Comment saved on this device.' });
    } catch {
      setFeedback({ text: sharing ? 'Could not share your comment. Try again.' : 'Could not save your comment. Try again.', error: true });
    } finally {
      busy.current = false;
      setPosting(false);
    }
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={typography.sectionTitle}>Reviews</Text>
      <TextInput
        accessibilityLabel="Write a comment"
        placeholder="Write a comment…"
        placeholderTextColor={colors.placeholder}
        maxLength={maxCommentLength}
        multiline
        textAlignVertical="top"
        editable={!posting}
        value={draft}
        onChangeText={value => { submission.current = null; setDraft(value); setFeedback(null); }}
        style={styles.input}
      />
      <Pressable accessibilityRole="button"
        disabled={!canPost} accessibilityState={{ disabled: !canPost, busy: posting }}
        onPress={submit}
        style={({ pressed }) => [styles.post, (!canPost || pressed) && styles.muted]}>
        <Text style={typography.button}>{posting ? 'Posting…' : sharing ? 'Share comment' : 'Save comment on this device'}</Text>
      </Pressable>
      {feedback && (
        <Text accessibilityLiveRegion="polite" style={[typography.caption, feedback.error && styles.error]}>
          {feedback.text}
        </Text>
      )}
      {reviews.loadError && (
        <Text style={styles.error}>Could not load previously saved comments.</Text>
      )}
      {reviews.loading ? (
        <Text style={typography.caption}>Loading comments…</Text>
      ) : comments.length === 0 && !reviews.loadError ? (
        <Text style={typography.caption}>No reviews yet.</Text>
      ) : comments.map(comment => (
        <View key={comment.id} style={styles.comment}>
          <View style={styles.byline}>
            <Text style={styles.author}>{comment.author}</Text>
            <Text style={typography.caption}>{new Date(comment.createdAt).toLocaleDateString()}</Text>
          </View>
          <Text style={typography.body}>{comment.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.divider, paddingTop: spacing.lg },
  input: {
    ...typography.body, minHeight: 88, padding: spacing.md, borderRadius: radii.control,
    backgroundColor: colors.selected,
  },
  post: {
    minHeight: sizes.touchTarget, alignSelf: 'flex-end', justifyContent: 'center',
    paddingHorizontal: spacing.lg, borderRadius: radii.pill, backgroundColor: colors.routeAction,
  },
  muted: { opacity: 0.55 },
  error: { ...typography.caption, color: '#A63636' },
  comment: { backgroundColor: colors.selected, borderRadius: radii.control, padding: spacing.md, gap: spacing.xs },
  byline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.xs },
  author: { ...typography.button, flexShrink: 1 },
});
