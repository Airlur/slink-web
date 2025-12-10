// src/pages/NotFoundPage.tsx
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FileQuestion } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 text-center">
      <div className="rounded-full bg-muted p-4">
        <FileQuestion className="h-12 w-12 text-muted-foreground" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight">404 - 页面未找到</h1>
      <p className="max-w-[500px] text-muted-foreground">
        抱歉，您访问的页面不存在。它可能已被移动、删除，或者您输入的网址有误。
      </p>
      <Button asChild className="mt-4">
        <Link to="/dashboard">返回概览</Link>
      </Button>
    </div>
  );
}
