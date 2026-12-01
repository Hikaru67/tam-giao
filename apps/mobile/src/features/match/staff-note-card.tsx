import { Text } from '@tamgiao/ui-mobile';
import { View } from 'react-native';
import { MATCH_COPY } from './copy.js';

export interface StaffNoteCardProps {
  readonly note: string | null;
}

/**
 * Thẻ hiển thị lời nhắn từ chuyên viên Tâm Giao cho cặp ghép đôi; ẩn hoàn toàn khi trống.
 */
export function StaffNoteCard({ note }: StaffNoteCardProps) {
  if (note === null) return null;
  const trimmed = note.trim();
  if (trimmed.length === 0) return null;

  return (
    <View
      testID="match-staff-note"
      className="p-space-md rounded-xl bg-tertiary-fixed/40 border border-tertiary-fixed-dim/60 gap-space-xs"
    >
      <Text variant="title-md" className="font-bold text-on-tertiary-fixed">
        {MATCH_COPY.staffNote.title}
      </Text>
      <Text variant="body-sm" className="text-on-tertiary-fixed-variant">
        {MATCH_COPY.staffNote.subtitle}
      </Text>
      <Text variant="body-md" className="text-on-surface italic leading-relaxed">
        {trimmed}
      </Text>
    </View>
  );
}
