
import React from 'react';
import PrintHistoryClient from './PrintHistoryClient';

export default function PrintHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  return <PrintHistoryClient id={id} />;
}
