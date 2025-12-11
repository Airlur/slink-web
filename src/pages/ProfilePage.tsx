// src/pages/ProfilePage.tsx
import { useAuthStore } from '@/store/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { User, Mail, Calendar, Settings, Phone, Shield } from 'lucide-react';

export function ProfilePage() {
  const { user } = useAuthStore();

  if (!user) {
    return <div>请先登录</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.avatar} alt={user.nickname} />
            <AvatarFallback className="text-2xl">{user.nickname?.charAt(0) || user.username.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <CardTitle className="text-2xl">{user.nickname || user.username}</CardTitle>
            <CardDescription className="text-base">@{user.username}</CardDescription>
          </div>
          <div className="ml-auto">
            <Button variant="outline" asChild>
              <Link to="/settings">
                <Settings className="mr-2 h-4 w-4" />
                编辑资料
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">邮箱</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">手机号</p>
                <p className="text-sm text-muted-foreground">{user.phone || '未绑定'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Shield className="h-5 w-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">角色权限</p>
                <p className="text-sm text-muted-foreground">
                  {user.role === 2 ? '管理员' : '普通用户'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 border rounded-lg">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium">注册时间</p>
                <p className="text-sm text-muted-foreground">
                  {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '未知'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
