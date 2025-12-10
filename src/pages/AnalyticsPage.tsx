// src/pages/AnalyticsPage.tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3 } from 'lucide-react';

export function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">数据统计</h3>
        <p className="text-sm text-muted-foreground">
          查看所有链接的聚合数据分析。
        </p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总点击量</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">--</div>
            <p className="text-xs text-muted-foreground">
              (需后端聚合接口支持)
            </p>
          </CardContent>
        </Card>
        {/* 其他卡片占位 */}
      </div>

      <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed">
        <div className="rounded-full bg-muted p-4 mb-4">
          <BarChart3 className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">更多高级分析即将推出</h3>
        <p className="text-sm text-muted-foreground max-w-sm mt-2">
          我们正在开发全局流量趋势、地理分布热力图以及设备来源分析功能。目前您可以点击具体短链接查看单链详情。
        </p>
      </Card>
    </div>
  );
}
