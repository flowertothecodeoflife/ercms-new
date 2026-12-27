import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../lib/theme';

const STATUS_MAP = {
  // equbs
  draft:       { bg: '#6c757d22', text: '#8a8d9b', label: 'Draft' },
  active:      { bg: '#2fbf7122', text: '#2fbf71', label: 'Active' },
  suspended:   { bg: '#f4a81d22', text: '#f4a81d', label: 'Suspended' },
  completed:   { bg: '#6c63ff22', text: '#6c63ff', label: 'Completed' },
  cancelled:   { bg: '#e5484d22', text: '#e5484d', label: 'Cancelled' },
  // memberships / withdrawals
  pending:     { bg: '#f4a81d22', text: '#f4a81d', label: 'Pending' },
  approved:    { bg: '#2fbf7122', text: '#2fbf71', label: 'Approved' },
  rejected:    { bg: '#e5484d22', text: '#e5484d', label: 'Rejected' },
  exited:      { bg: '#6c757d22', text: '#8a8d9b', label: 'Exited' },
  // contributions
  submitted:   { bg: '#f4a81d22', text: '#f4a81d', label: 'Submitted' },
  verified:    { bg: '#2fbf7122', text: '#2fbf71', label: 'Verified' },
  outstanding: { bg: '#e5484d22', text: '#e5484d', label: 'Outstanding' },
  // payouts / rotations
  scheduled:   { bg: '#6c63ff22', text: '#6c63ff', label: 'Scheduled' },
  processed:   { bg: '#2fbf7122', text: '#2fbf71', label: 'Processed' },
  skipped:     { bg: '#6c757d22', text: '#8a8d9b', label: 'Skipped' },
};

export default function StatusBadge({ status, style }) {
  const map = STATUS_MAP[status?.toLowerCase()] || { bg: '#6c757d22', text: '#8a8d9b', label: status ?? '—' };
  return (
    <View style={[{ backgroundColor: map.bg, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }, style]}>
      <Text style={{ color: map.text, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' }}>
        {map.label}
      </Text>
    </View>
  );
}
