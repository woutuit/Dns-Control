import { useGetDashboardSummary, useGetRecentActivity, getGetDashboardSummaryQueryKey, getGetRecentActivityQueryKey } from "@workspace/api-client-react";
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Clock, Globe, Shield, Server } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

function StatCard({ title, value, icon: Icon, description, loading, color = "primary" }: any) {
  return (
    <Card className="relative overflow-hidden group hover:border-primary/50 transition-colors">
      <div className={`absolute inset-0 bg-${color}/5 opacity-0 group-hover:opacity-100 transition-opacity`} />
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={`p-2 rounded-md bg-${color}/10 text-${color}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-7 w-20 mb-1" />
        ) : (
          <div className="text-2xl font-bold font-mono">{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() }
  });
  
  const { data: activities, isLoading: isActivitiesLoading } = useGetRecentActivity({
    query: { queryKey: getGetRecentActivityQueryKey() }
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Infrastructure overview and recent activity.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Domains" 
          value={summary?.totalDomains} 
          icon={Globe} 
          loading={isSummaryLoading}
          description={`${summary?.activeDomains || 0} active`}
        />
        <StatCard 
          title="Websites" 
          value={summary?.totalWebsites} 
          icon={Server} 
          loading={isSummaryLoading}
          description={`${summary?.onlineWebsites || 0} online`}
          color="accent"
        />
        <StatCard 
          title="Expiring Soon" 
          value={summary?.expiringDomains} 
          icon={AlertTriangle} 
          loading={isSummaryLoading}
          color="destructive"
          description="Requires attention"
        />
        <StatCard 
          title="SSL Certificates" 
          value={summary?.sslActiveCount} 
          icon={Shield} 
          loading={isSummaryLoading}
          color="green-500"
          description="Active and secured"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4 border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>System Status</CardTitle>
              <CardDescription>Current infrastructure health</CardDescription>
            </div>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-green-500/10 flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">DNS Resolution</p>
                    <p className="text-xs text-muted-foreground">All nameservers responding</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">Operational</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-green-500/10 flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Website Routing</p>
                    <p className="text-xs text-muted-foreground">Load balancers healthy</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">Operational</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Clock className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">SSL Provisioning</p>
                    <p className="text-xs text-muted-foreground">1 cert pending generation</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Processing</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border-border">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest infrastructure changes</CardDescription>
          </CardHeader>
          <CardContent>
            {isActivitiesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activities?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-20" />
                <p className="text-sm">No recent activity</p>
              </div>
            ) : (
              <div className="space-y-6">
                {activities?.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4">
                    <div className="mt-0.5">
                      <div className="h-2 w-2 mt-1.5 rounded-full bg-primary" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {activity.description}
                      </p>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <span className="font-mono text-[10px] bg-muted px-1 py-0.5 rounded mr-2">
                          {activity.entityName}
                        </span>
                        {new Date(activity.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}