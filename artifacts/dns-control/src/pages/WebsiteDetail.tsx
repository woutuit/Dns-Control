import { useRoute, Link } from "wouter";
import { 
  useGetWebsite,
  useUpdateWebsite,
  getGetWebsiteQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, Server, Globe, Shield, RefreshCcw, CheckCircle2, XCircle, LayoutTemplate, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

const frameworks = ["React", "Next.js", "Vue", "Static", "Node.js", "Python"];

const updateSettingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  framework: z.string().min(1, "Framework is required"),
});

const updateRoutingSchema = z.object({
  originUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  redirectUrl: z.string().url("Must be a valid URL").optional().nullable().or(z.literal("")),
});

export function WebsiteDetail() {
  const [, params] = useRoute("/websites/:id");
  const websiteId = Number(params?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: website, isLoading } = useGetWebsite(websiteId, {
    query: { enabled: !!websiteId, queryKey: getGetWebsiteQueryKey(websiteId) }
  });

  const updateWebsite = useUpdateWebsite({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWebsiteQueryKey(websiteId) });
        toast({ title: "Settings saved" });
      },
      onError: () => toast({ title: "Error saving settings", variant: "destructive" })
    }
  });

  const settingsForm = useForm<z.infer<typeof updateSettingsSchema>>({
    resolver: zodResolver(updateSettingsSchema),
    values: {
      title: website?.title || "",
      framework: website?.framework || "Static",
    },
  });

  const routingForm = useForm<z.infer<typeof updateRoutingSchema>>({
    resolver: zodResolver(updateRoutingSchema),
    values: {
      originUrl: website?.originUrl || "",
      redirectUrl: website?.redirectUrl || "",
    },
  });

  if (isLoading) return <div className="p-8"><Skeleton className="h-12 w-64 mb-8" /><Skeleton className="h-64 w-full" /></div>;
  if (!website) return <div className="p-8 text-center">Website not found</div>;

  const onSettingsSubmit = (data: z.infer<typeof updateSettingsSchema>) => {
    updateWebsite.mutate({ id: websiteId, data: data as any });
  };

  const onRoutingSubmit = (data: z.infer<typeof updateRoutingSchema>) => {
    updateWebsite.mutate({ id: websiteId, data: data as any });
  };

  const deploy = () => {
    updateWebsite.mutate({ id: websiteId, data: { status: "deploying" } }, {
      onSuccess: () => {
        toast({ title: "Deployment started" });
        // Simulate deployment finishing after 3s
        setTimeout(() => {
          updateWebsite.mutate({ id: websiteId, data: { status: "online" } });
          queryClient.invalidateQueries({ queryKey: getGetWebsiteQueryKey(websiteId) });
        }, 3000);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" asChild className="shrink-0">
            <Link href="/websites">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-3xl font-bold tracking-tight">{website.title}</h1>
              <Badge variant={website.status === 'online' ? 'default' : 'secondary'} 
                     className={website.status === 'online' ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20' : ''}>
                {website.status.toUpperCase()}
              </Badge>
            </div>
            <a href={`https://${website.domainName}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors flex items-center mt-1">
              <Globe className="h-3 w-3 mr-1" />
              {website.domainName}
            </a>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => window.open(`https://${website.domainName}`, '_blank')}>
            Visit
          </Button>
          <Button onClick={deploy} disabled={website.status === 'deploying'}>
            <RefreshCcw className={`mr-2 h-4 w-4 ${website.status === 'deploying' ? 'animate-spin' : ''}`} />
            {website.status === 'deploying' ? 'Deploying...' : 'Deploy'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Network className="mr-2 h-5 w-5 text-primary" />
                Routing Configuration
              </CardTitle>
              <CardDescription>Configure how requests to {website.domainName} are handled</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...routingForm}>
                <form onSubmit={routingForm.handleSubmit(onRoutingSubmit)} className="space-y-4">
                  <FormField control={routingForm.control} name="originUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Origin Backend URL</FormLabel>
                      <FormControl><Input placeholder="https://internal-api.example.com" {...field} /></FormControl>
                      <FormDescription>Traffic will be proxied transparently to this origin.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={routingForm.control} name="redirectUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Redirect URL (Optional)</FormLabel>
                      <FormControl><Input placeholder="https://new-domain.com" {...field} value={field.value || ""} /></FormControl>
                      <FormDescription>If set, visitors will be HTTP 301 redirected here instead of the origin.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" disabled={updateWebsite.isPending || !routingForm.formState.isDirty}>Save Routing</Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <LayoutTemplate className="mr-2 h-5 w-5 text-primary" />
                Project Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...settingsForm}>
                <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={settingsForm.control} name="title" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Title</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={settingsForm.control} name="framework" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Framework Preset</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {frameworks.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <Button type="submit" disabled={updateWebsite.isPending || !settingsForm.formState.isDirty}>Save Settings</Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm font-medium">SSL Certificate</span>
                {website.sslStatus === 'active' ? (
                  <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 border-0">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-yellow-500 border-yellow-500/20 bg-yellow-500/10 border-0">
                    Pending
                  </Badge>
                )}
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm font-medium">Framework</span>
                <span className="text-sm text-muted-foreground">{website.framework}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm font-medium">Last Deploy</span>
                <span className="text-sm text-muted-foreground">
                  {website.lastDeployedAt ? new Date(website.lastDeployedAt).toLocaleDateString() : 'Never'}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}