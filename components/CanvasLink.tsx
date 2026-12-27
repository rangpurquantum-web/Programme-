'use client';
import { useParams } from 'next/navigation';

export default function CanvasLink() {
  const { id } = useParams<{ id: string }>();
  if (!id) return null;
  return <a href={`/canvas/${id}`} style={{ position: 'fixed', right: 12, top: 8, zIndex: 100, padding: '6px 12px', borderRadius: 8, background: '#0d99ff', color: '#fff', fontSize: 13, textDecoration: 'none' }}>🎨 ক্যানভাস</a>;
}
