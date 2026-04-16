import { Link, useLocation } from "wouter";
import { Activity, Globe, Home, Server, Settings, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Domains", href: "/domains", icon: Globe },
  { name: "Websites", href: "/websites", icon: Server },
  { name: "Activity", href: "/activity", icon: Activity },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 flex-col border-r border-border bg-card/50 backdrop-blur-sm z-10">
        <div className="flex h-14 items-center px-6 border-b border-border">
          <Zap className="h-5 w-5 text-primary mr-2" />
          <span className="font-bold tracking-tight text-lg">Cockpit</span>
        </div>
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="space-y-1 px-3">
            {navigation.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.name} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer group",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "mr-3 flex-shrink-0 h-4 w-4",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                      )}
                      aria-hidden="true"
                    />
                    {item.name}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs">
              AD
            </div>
            <div className="text-sm">
              <p className="font-medium">Admin User</p>
              <p className="text-muted-foreground text-xs">System Operator</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center justify-between border-b border-border bg-background/80 backdrop-blur-sm px-6 md:px-8 z-10">
          <div className="md:hidden flex items-center">
            <Zap className="h-5 w-5 text-primary mr-2" />
            <span className="font-bold tracking-tight">Cockpit</span>
          </div>
          <div className="flex items-center space-x-4 ml-auto">
            {/* Header actions could go here */}
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
              <span>System Operational</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 md:p-8 animate-in fade-in duration-300">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}