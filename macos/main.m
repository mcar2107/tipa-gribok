#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

@interface GameDelegate : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler>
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
    NSMenuItem *editItem = [bar addItemWithTitle:@"" action:nil keyEquivalent:@""];
    NSMenu *editMenu = [[NSMenu alloc] initWithTitle:@"Правка"];
    [editMenu addItemWithTitle:@"Вырезать" action:@selector(cut:) keyEquivalent:@"x"];
    [editMenu addItemWithTitle:@"Копировать" action:@selector(copy:) keyEquivalent:@"c"];
    [editMenu addItemWithTitle:@"Вставить" action:@selector(paste:) keyEquivalent:@"v"];
    [editMenu addItemWithTitle:@"Выделить всё" action:@selector(selectAll:) keyEquivalent:@"a"];
    editItem.submenu = editMenu;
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
    self.window.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config.userContentController addScriptMessageHandler:self name:@"saveLevel"];
    self.web = [[WKWebView alloc] initWithFrame:frame configuration:config];
    self.web.navigationDelegate = self;
    self.web.UIDelegate = self;
    self.window.contentView = self.web;
    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
    [self.window makeFirstResponder:self.web];
    NSURL *game = [NSBundle.mainBundle URLForResource:@"game" withExtension:@"html"];
    [self.web loadFileURL:game allowingReadAccessToURL:game];
}
- (void)webView:(WKWebView *)web runOpenPanelWithParameters:(WKOpenPanelParameters *)parameters
    initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))completion {
    NSOpenPanel *panel = NSOpenPanel.openPanel;
    panel.allowedContentTypes = @[UTTypeJSON];
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result) {
        completion(result == NSModalResponseOK ? panel.URLs : nil);
    }];
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame || !message.frameInfo.request.URL.isFileURL ||
        ![message.body isKindOfClass:NSString.class]) return;
    NSString *json = message.body;
    NSSavePanel *panel = NSSavePanel.savePanel;
    panel.allowedContentTypes = @[UTTypeJSON];
    panel.nameFieldStringValue = @"level.json";
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result) {
        if (result != NSModalResponseOK) return;
        NSError *error;
        if (![json writeToURL:panel.URL atomically:YES encoding:NSUTF8StringEncoding error:&error])
            [NSApp presentError:error];
    }];
}
- (void)webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)nav {
    [self.window makeFirstResponder:web];
#ifdef SMOKE_TEST
    [web callAsyncJavaScript:@"return await window.smokeTest()"
                   arguments:@{}
                     inFrame:nil
              inContentWorld:WKContentWorld.pageWorld
           completionHandler:^(id result, NSError *error) {
        if (error || !result) {
            NSLog(@"WebKit smoke test failed: %@", error);
            exit(EXIT_FAILURE);
        }
        NSLog(@"%@", result);
        [NSApp terminate:nil];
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
