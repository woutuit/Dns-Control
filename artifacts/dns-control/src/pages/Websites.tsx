import { useState } from "react";
import { Link } from "wouter";
import { 
  useListWebsites, 
  useCreateWebsite, 
  useDeleteWebsite,
  useListDomains,
  getListWebsitesQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Search, Server, Shield, Trash2, MoreVertical, ExternalLink, Globe, LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const frameworks = ["React", "Next.js", "Vue", "Static", "Node.js", "Python"];

const createWebsiteSchema = z.object({
  domainId: z.coerce.number().min(1, "Domain is required"),
  title: z.string().min(1, "Title is required"),
  framework: z.string().min(1, "Framework is required"),
  originUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export function Websites() {
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: websites, isLoading } = useListWebsites({
    query: { queryKey: getListWebsitesQueryKey() }
  });

  const { data: domains } = useListDomains();

  const createWebsite = useCreateWebsite({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWebsitesQueryKey() });
        setCreateOpen(false);
        form.reset();
        toast({ title: "Website created", description: "Your website has been successfully created." });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to create website.", variant: "destructive" });
      }
    }
  });

  const deleteWebsite = useDeleteWebsite({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWebsitesQueryKey() });
        toast({ title: "Website deleted" });
      }
    }
  });

  const form = useForm<z.infer<typeof createWebsiteSchema>>({
    resolver: zodResolver(createWebsiteSchema),
    defaultValues: {
      domainId: undefined,
      title: "",
      framework: "Static",
      originUrl: "https://",
    },
  });

  function onSubmit(values: z.infer<typeof createWebsiteSchema>) {
    createWebsite.mutate({ data: {
      ...values,
      originUrl: values.originUrl || "https://example-origin.com"
    } as any});
  }

  const filteredWebsites = websites?.filter(w => 
    w.title.toLowerCase().includes(search.toLowerCase()) || 
    w.domainName.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'online': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'deploying': return 'bg-primary/10 text-primary border-primary/20 animate-pulse';
      case 'error': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'offline': return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
      default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Websites</h1>
          <p className="text-muted-foreground">Manage deployments, routing, and environment settings.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Website
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Website</DialogTitle>
              <DialogDescription>
                Link a domain to a deployment origin.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Name</FormLabel>
                      <FormControl><Input placeholder="my-awesome-site" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="domainId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Domain</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a domain" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {domains?.map(d => (
                            <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="framework"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Framework Preset</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select framework" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {frameworks.map(f => (
                            <SelectItem key={f} value={f}>{f}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="originUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Origin URL (Optional)</FormLabel>
                      <FormControl><Input placeholder="https://backend.example.internal" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createWebsite.isPending}>
                    {createWebsite.isPending ? "Creating..." : "Create Website"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search websites..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="animate-pulse h-[200px]">
              <CardContent className="p-6 h-full flex flex-col justify-between">
                <div className="flex justify-between">
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-6 w-16" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : filteredWebsites?.length === 0 ? (
          <div className="col-span-full">
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <Server className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                <h3 className="text-lg font-medium mb-1">No websites found</h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm">
                  {search ? "No websites match your search." : "Create your first website by linking a domain to a deployment."}
                </p>
                {!search && (
                  <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" /> New Website</Button>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          filteredWebsites?.map((website) => (
            <Card key={website.id} className="group hover:border-primary/50 transition-colors flex flex-col">
              <CardContent className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="space-y-1">
                    <Link href={`/websites/${website.id}`} className="font-semibold text-lg hover:text-primary transition-colors cursor-pointer">
                      {website.title}
                    </Link>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Globe className="h-3.5 w-3.5 mr-1.5" />
                      {website.domainName}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="-mr-2 -mt-2 h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/websites/${website.id}`} className="cursor-pointer">
                          <ExternalLink className="mr-2 h-4 w-4" /> Manage
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Website</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete <strong>{website.title}</strong>? The domain will remain active, but routing will be disabled.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteWebsite.mutate({ id: website.id })} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                              {deleteWebsite.isPending ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                
                <div className="mt-auto space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className={getStatusColor(website.status)}>
                      {website.status.charAt(0).toUpperCase() + website.status.slice(1)}
                    </Badge>
                    <Badge variant="secondary" className="flex items-center bg-secondary text-secondary-foreground border-border">
                      <LayoutTemplate className="mr-1 h-3 w-3" />
                      {website.framework}
                    </Badge>
                    {website.sslStatus === 'active' && (
                      <Badge variant="outline" className="border-green-500/30 text-green-500 bg-green-500/10">
                        <Shield className="mr-1 h-3 w-3" /> SSL
                      </Badge>
                    )}
                  </div>
                  
                  <div className="text-xs text-muted-foreground border-t border-border pt-3">
                    {website.lastDeployedAt 
                      ? `Last deployed ${new Date(website.lastDeployedAt).toLocaleDateString()}`
                      : 'Never deployed'}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}