
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  LogOut,
  User as UserIcon,
  Trophy,
  Target,
  Menu,
  X,
  Star,
  Edit
} from 'lucide-react';
import { AppLogo } from '@/components/app-logo';
import { ThemeToggle } from '@/components/theme-toggle';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import React from 'react';

interface AppHeaderProps {
  openProfileEditor?: () => void;
}

export function AppHeader({ openProfileEditor }: AppHeaderProps) {
  const { user, profile, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const getInitials = (name?: string | null) => {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return parts[0][0] + parts[parts.length - 1][0];
    }
    return name[0];
  };

  const navLinks = [
    { href: '/goals', text: 'Goals', icon: <Target className="mr-2 h-5 w-5" /> },
    { href: '/dashboard', text: 'Dashboard', icon: <LayoutDashboard className="mr-2 h-5 w-5" /> },
    { href: '/gamification', text: 'Progress', icon: <Trophy className="mr-2 h-5 w-5" /> },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <div className="mr-auto flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <AppLogo className="h-8 w-8 text-primary" />
            <span className="font-bold text-xl font-headline">Routinely</span>
          </Link>
          {user && (
            <div className="hidden md:flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-9 w-9 border-2 border-primary">
                      <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? 'User'} />
                      <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.displayName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {openProfileEditor && (
                    <DropdownMenuItem onClick={openProfileEditor}>
                      <Edit className="mr-2 h-4 w-4" />
                      <span>Edit Profile</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {profile && (
                <div className="flex items-center gap-1 text-sm font-semibold text-amber-500">
                   {profile.score}
                  <Star className="h-4 w-4 fill-amber-400" />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <nav className="hidden md:flex items-center gap-2">
              {navLinks.map((link) => (
                <Button key={link.href} variant="ghost" asChild>
                  <Link href={link.href}>
                    {link.icon}
                    {link.text}
                  </Link>
                </Button>
              ))}
            </nav>
          )}
          {user && (
             <Button variant="default" asChild className="hidden md:flex">
                <Link href="/">Tasks & Goals</Link>
              </Button>
          )}
          <ThemeToggle />
          {user && (
            <div className="md:hidden">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Menu className="h-6 w-6" />
                    <span className="sr-only">Open menu</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader>
                    <SheetTitle className="sr-only">Mobile Menu</SheetTitle>
                  </SheetHeader>
                  <div className="flex flex-col gap-4 pt-8">
                     <Link href="/" className="flex items-center gap-2 mb-4" onClick={() => setIsMobileMenuOpen(false)}>
                        <AppLogo className="h-8 w-8 text-primary" />
                        <span className="font-bold text-xl font-headline">Routinely</span>
                    </Link>
                    {user && (
                       <div className="flex items-center gap-2 border-y py-4">
                        <Avatar className="h-10 w-10 border-2 border-primary">
                          <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? 'User'} />
                          <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium leading-none">{user.displayName}</p>
                          <div className="flex items-center gap-1 text-sm font-semibold text-amber-500">
                            <Star className="h-4 w-4 fill-amber-400" />
                            {profile?.score || 0}
                          </div>
                        </div>
                      </div>
                    )}
                    <Button variant="ghost" asChild className="justify-start text-lg py-6" onClick={() => setIsMobileMenuOpen(false)}>
                        <Link href="/">
                          <Target className="mr-2 h-5 w-5" />
                          Tasks & Goals
                        </Link>
                    </Button>
                    {navLinks.map((link) => (
                      <Button key={link.href} variant="ghost" asChild className="justify-start text-lg py-6" onClick={() => setIsMobileMenuOpen(false)}>
                        <Link href={link.href}>
                          {link.icon}
                          {link.text}
                        </Link>
                      </Button>
                    ))}
                    <DropdownMenuSeparator />
                     {openProfileEditor && (
                        <Button variant="ghost" className="justify-start text-lg py-6" onClick={() => {openProfileEditor(); setIsMobileMenuOpen(false);}}>
                            <Edit className="mr-2 h-5 w-5" />
                            <span>Edit Profile</span>
                        </Button>
                      )}
                    <Button variant="ghost" className="justify-start text-lg py-6" onClick={signOut}>
                        <LogOut className="mr-2 h-5 w-5" />
                        <span>Log out</span>
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
