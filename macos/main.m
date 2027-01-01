#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface GameDelegate : NSObject <NSApplicationDelegate, WKNavigationDelegate>
@property(strong) NSWindow *window;
@property(strong) WKWebView *web;
@end
@implementation GameDelegate
- (void)applicationDidFinishLaunching:(NSNotification *)note {
    NSMenu *bar = [NSMenu new];
    NSMenuItem *appItem = [bar addItemWithTitle:@"" action:nil keyEquivalent:@""];
    NSMenu *menu = [[NSMenu alloc] initWithTitle:@"Типа грибок"];
    [menu addItemWithTitle:@"Скрыть Типа грибок" action:@selector(hide:) keyEquivalent:@"h"];
    [menu addItem:[NSMenuItem separatorItem]];
    [menu addItemWithTitle:@"Завершить Типа грибок" action:@selector(terminate:) keyEquivalent:@"q"];
    appItem.submenu = menu;
    NSMenuItem *winItem = [bar addItemWithTitle:@"" action:nil keyEquivalent:@""];
    NSMenu *viewMenu = [[NSMenu alloc] initWithTitle:@"Окно"];
    [viewMenu addItemWithTitle:@"Свернуть" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    NSMenuItem *full = [viewMenu addItemWithTitle:@"На весь экран" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    full.keyEquivalentModifierMask = NSEventModifierFlagControl | NSEventModifierFlagCommand;
    [viewMenu addItemWithTitle:@"Закрыть" action:@selector(performClose:) keyEquivalent:@"w"];
    winItem.submenu = viewMenu;
    NSApp.mainMenu = bar;
    NSRect visible = NSScreen.mainScreen.visibleFrame;
    CGFloat w = MIN(1280, MIN(visible.size.width * .92, (visible.size.height-50)*16/9));
    NSRect frame = NSMakeRect(0,0,w,w*9/16);
    self.window = [[NSWindow alloc] initWithContentRect:frame styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"Типа грибок";
    self.window.releasedWhenClosed = NO;
    self.window.contentMinSize = NSMakeSize(512,288);
    self.window.contentAspectRatio = NSMakeSize(16,9);
    self.window.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    self.web = [[WKWebView alloc] initWithFrame:frame configuration:config];
    self.web.navigationDelegate = self;
    self.window.contentView = self.web;
    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
    [self.window makeFirstResponder:self.web];
    NSURL *game = [NSBundle.mainBundle URLForResource:@"game" withExtension:@"html"];
    [self.web loadFileURL:game allowingReadAccessToURL:game];
}
- (void)webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)nav {
    [self.window makeFirstResponder:web];
#ifdef SMOKE_TEST
    [web evaluateJavaScript:@"(()=>{const key=(code)=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));muted=musicOff=false;let r=[mode,screenEl.width,screenEl.height];key('Enter');key('ArrowRight');key('Space');for(let i=0;i<40;i++)update(1/120);draw();r.push(mode,p.x,p.y);key('ArrowDown');update(1/120);draw();r.push(p.diving,p.vy);start();p.x=404;key('Space');for(let i=0;i<160;i++)update(1/120);draw();r.push(ledges[0].used,p.shield);start();key('ArrowRight');for(let i=0;i<122;i++){if(i===25)key('Space');update(1/120)}draw();r.push(bugs[0].hp,p.y,p.vy);key('Escape');draw();r.push(mode);return JSON.stringify(r)})()" completionHandler:^(id result, NSError *error) {
        NSLog(@"Test result %@, error %@", result, error);
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{
            [web evaluateJavaScript:@"(()=>{let report=[musicBuffers.map(b=>b.duration),audioCtx?.state];advance();for(let i=0;i<3;i++){loadLevel(i);draw();report.push(activeTheme)}p.x=1960;draw();report.push(activeTheme,musicNode?.loop);bugs[5].hp=0;draw();report.push(activeTheme);pause();report.push(musicNode===null);return JSON.stringify(report)})()" completionHandler:^(id value, NSError *err){
                NSLog(@"Track duration, state, loop and pause %@ %@",value,err);
                [NSApp terminate:nil];
            }];
        });
    }];
#endif
}
- (void)applicationDidResignActive:(NSNotification *)note {
    [self.web evaluateJavaScript:@"if(typeof window.onblur==='function')window.onblur()" completionHandler:nil];
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {return YES;}
@end
int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        GameDelegate *delegate = [GameDelegate new];
        app.delegate = delegate;
        [app run];
        (void)delegate.window;
    }
    return 0;
}
