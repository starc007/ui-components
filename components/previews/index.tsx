import { type ComponentType, lazy, Suspense } from "react";

// Every preview is a client component dragging the library + motion with it.
// Lazy chunks keep a page's JS limited to the previews it actually renders.
// Prerendering waits for each chunk, so the HTML still has the preview.
function dynamic(load: () => Promise<ComponentType>): ComponentType {
  const Lazy = lazy(() => load().then((component) => ({ default: component })));
  return function Preview() {
    return (
      <Suspense fallback={null}>
        <Lazy />
      </Suspense>
    );
  };
}

export const previews: Record<string, ComponentType> = {
  "motion/bookshelf": dynamic(() =>
    import("./motion/bookshelf.preview").then((m) => m.BookshelfPreview),
  ),
  "motion/dropdown-menu": dynamic(() =>
    import("./motion/dropdown-menu.preview").then((m) => m.DropdownMenuPreview),
  ),
  "motion/before-after-slider": dynamic(() =>
    import("./motion/before-after-slider.preview").then((m) => m.BeforeAfterSliderPreview),
  ),
  "motion/alert": dynamic(() =>
    import("./motion/alert.preview").then((m) => m.AlertPreview),
  ),
  "motion/collapsible": dynamic(() =>
    import("./motion/collapsible.preview").then((m) => m.CollapsiblePreview),
  ),
  "motion/aspect-ratio": dynamic(() =>
    import("./motion/aspect-ratio.preview").then((m) => m.AspectRatioPreview),
  ),
  "motion/timeline": dynamic(() =>
    import("./motion/timeline.preview").then((m) => m.TimelinePreview),
  ),
  "motion/arc-picker": dynamic(() =>
    import("./motion/arc-picker.preview").then((m) => m.ArcPickerPreview),
  ),
  "agents/voice-orb": dynamic(() =>
    import("./agents/voice-orb.preview").then((m) => m.VoiceOrbPreview),
  ),
  "agents/voice-note": dynamic(() =>
    import("./agents/voice-note.preview").then((m) => m.VoiceNotePreview),
  ),
  "agents/context-meter": dynamic(() =>
    import("./agents/context-meter.preview").then((m) => m.ContextMeterPreview),
  ),
  "motion/sortable-stack": dynamic(() =>
    import("./motion/sortable-stack.preview").then((m) => m.SortableListPreview),
  ),
  "motion/morphing-lightbox": dynamic(() =>
    import("./motion/morphing-lightbox.preview").then((m) => m.MorphingLightboxPreview),
  ),
  "motion/image-viewer": dynamic(() =>
    import("./motion/morphing-lightbox.preview").then((m) => m.MorphingLightboxPreview),
  ),
  "motion/date-range-picker": dynamic(() =>
    import("./motion/date-range-picker.preview").then((m) => m.DateRangePickerPreview),
  ),
  "motion/card": dynamic(() =>
    import("./motion/card.preview").then((m) => m.CardPreview),
  ),
  "motion/color-picker": dynamic(() =>
    import("./motion/color-picker.preview").then((m) => m.ColorPickerPreview),
  ),
  "motion/pagination": dynamic(() =>
    import("./motion/pagination.preview").then((m) => m.PaginationPreview),
  ),
  "motion/avatar-group": dynamic(() =>
    import("./motion/avatar-group.preview").then((m) => m.AvatarGroupPreview),
  ),
  "motion/color-selector": dynamic(() =>
    import("./motion/color-selector.preview").then((m) => m.ColorSelectorPreview),
  ),
  "motion/breadcrumb": dynamic(() =>
    import("./motion/breadcrumb.preview").then((m) => m.BreadcrumbPreview),
  ),
  "agents/chat-app": dynamic(() =>
    import("./agents/chat-app.preview").then(
      (m) => m.ChatAppPreview,
    ),
  ),
  "agents/ai-sidebar": dynamic(() =>
    import("./agents/ai-sidebar.preview").then((m) => m.AISidebarPreview),
  ),
  "agents/message-bubble": dynamic(() =>
    import("./agents/message-bubble.preview").then(
      (m) => m.MessageBubblePreview,
    ),
  ),
  "agents/message-bubble-avatars": dynamic(() =>
    import("./agents/message-bubble-avatars.preview").then(
      (m) => m.MessageBubbleAvatarsPreview,
    ),
  ),
  "agents/message-bubble-collapsible": dynamic(() =>
    import("./agents/message-bubble-collapsible.preview").then(
      (m) => m.MessageBubbleCollapsiblePreview,
    ),
  ),
  "agents/message": dynamic(() =>
    import("./agents/message.preview").then((m) => m.MessagePreview),
  ),
  "agents/message-scroller": dynamic(() =>
    import("./agents/message-scroller.preview").then(
      (m) => m.MessageScrollerPreview,
    ),
  ),
  "agents/prompt-input": dynamic(() =>
    import("./agents/prompt-input.preview").then((m) => m.PromptInputPreview),
  ),
  "agents/todo-list": dynamic(() =>
    import("./agents/todo-list.preview").then((m) => m.TodoListPreview),
  ),
  "agents/code-block": dynamic(() =>
    import("./agents/code-block.preview").then((m) => m.CodeBlockPreview),
  ),
  "agents/approval-card-question": dynamic(() =>
    import("./agents/approval-card-question.preview").then(
      (m) => m.ApprovalCardQuestionPreview,
    ),
  ),
  "agents/approval-card-review": dynamic(() =>
    import("./agents/approval-card-review.preview").then(
      (m) => m.ApprovalCardReviewPreview,
    ),
  ),
  "agents/tool-result-terminal": dynamic(() =>
    import("./agents/tool-result-terminal.preview").then(
      (m) => m.ToolResultTerminalPreview,
    ),
  ),
  "agents/file-diff": dynamic(() =>
    import("./agents/file-diff.preview").then((m) => m.FileDiffPreview),
  ),
  "agents/tool-result-request": dynamic(() =>
    import("./agents/tool-result-request.preview").then(
      (m) => m.ToolResultRequestPreview,
    ),
  ),
  "agents/streaming-response": dynamic(() =>
    import("./agents/streaming-response.preview").then(
      (m) => m.StreamingResponsePreview,
    ),
  ),
  "agents/image-generation": dynamic(() =>
    import("./agents/image-generation.preview").then(
      (m) => m.ImageGenerationPreview,
    ),
  ),
  "agents/tool-approval": dynamic(() =>
    import("./agents/tool-approval.preview").then(
      (m) => m.ToolApprovalPreview,
    ),
  ),
  "agents/citations": dynamic(() =>
    import("./agents/citations.preview").then((m) => m.CitationsPreview),
  ),
  "agents/agent-activity-text": dynamic(() =>
    import("./agents/agent-activity-text.preview").then(
      (m) => m.AgentActivityTextPreview,
    ),
  ),
  "agents/agent-activity-steps": dynamic(() =>
    import("./agents/agent-activity-steps.preview").then(
      (m) => m.AgentActivityStepsPreview,
    ),
  ),
  "agents/agent-activity-search": dynamic(() =>
    import("./agents/agent-activity-search.preview").then(
      (m) => m.AgentActivitySearchPreview,
    ),
  ),
  "agents/agent-activity-tools": dynamic(() =>
    import("./agents/agent-activity-tools.preview").then(
      (m) => m.AgentActivityToolsPreview,
    ),
  ),
  "agents/agent-activity-mixed": dynamic(() =>
    import("./agents/agent-activity.preview").then(
      (m) => m.AgentActivityMixedPreview,
    ),
  ),
  "agents/agent-trace": dynamic(() =>
    import("./agents/agent-trace.preview").then((m) => m.AgentTracePreview),
  ),
  "agents/thinking-shimmer": dynamic(() =>
    import("./agents/thinking-shimmer.preview").then(
      (m) => m.ThinkingShimmerPreview,
    ),
  ),
  "agents/agent-progress": dynamic(() =>
    import("./agents/agent-progress.preview").then(
      (m) => m.AgentProgressPreview,
    ),
  ),
  "agents/reasoning-text": dynamic(() =>
    import("./agents/reasoning-text.preview").then(
      (m) => m.ReasoningTextPreview,
    ),
  ),
  "blocks/infinite-masonry": dynamic(() =>
    import("./blocks/infinite-masonry.preview").then(
      (m) => m.InfiniteMasonryPreview,
    ),
  ),
  "blocks/notification-stack": dynamic(() =>
    import("./blocks/notification-stack.preview").then(
      (m) => m.NotificationStackPreview,
    ),
  ),
  "blocks/project-folder": dynamic(() =>
    import("./blocks/project-folder.preview").then(
      (m) => m.ProjectFolderPreview,
    ),
  ),
  "blocks/card-folder": dynamic(() =>
    import("./blocks/card-folder.preview").then((m) => m.CardFolderPreview),
  ),
  "blocks/knockout-bracket": dynamic(() =>
    import("./blocks/knockout-bracket.preview").then(
      (m) => m.KnockoutBracketPreview,
    ),
  ),
  "blocks/knockout-wheel": dynamic(() =>
    import("./blocks/knockout-wheel.preview").then((m) => m.KnockoutWheelPreview),
  ),
  "blocks/dynamic-island": dynamic(() =>
    import("./blocks/dynamic-island.preview").then((m) => m.DynamicIslandPreview),
  ),
  "blocks/swap": dynamic(() =>
    import("./blocks/swap.preview").then((m) => m.SwapPreview),
  ),
  "blocks/command-palette": dynamic(() =>
    import("./blocks/command-palette.preview").then((m) => m.CommandPalettePreview),
  ),
  "blocks/morphing-search": dynamic(() =>
    import("./blocks/morphing-search.preview").then(
      (m) => m.MorphingSearchPreview,
    ),
  ),
  "blocks/morphing-search-chips": dynamic(() =>
    import("./blocks/morphing-search-chips.preview").then((m) => m.MorphingSearchChipsPreview),
  ),
  "blocks/feedback-widget": dynamic(() =>
    import("./blocks/feedback-widget.preview").then((m) => m.FeedbackWidgetPreview),
  ),
  "casino/crash": dynamic(() =>
    import("./casino/crash.preview").then((m) => m.CrashPreview),
  ),
  "casino/crash-balloon": dynamic(() =>
    import("./casino/crash-balloon.preview").then((m) => m.CrashBalloonPreview),
  ),
  "casino/crash-tower": dynamic(() =>
    import("./casino/crash-tower.preview").then((m) => m.CrashTowerPreview),
  ),
  "casino/mines": dynamic(() =>
    import("./casino/mines.preview").then((m) => m.MinesPreview),
  ),
  "casino/plinko": dynamic(() =>
    import("./casino/plinko.preview").then((m) => m.PlinkoPreview),
  ),
  "casino/slide-game": dynamic(() =>
    import("./casino/slide-game.preview").then((m) => m.SlideGamePreview),
  ),
  "micro-interactions/like-button": dynamic(() =>
    import("./micro-interactions/like-button.preview").then((m) => m.LikeButtonPreview),
  ),
  "micro-interactions/bookmark-button": dynamic(() =>
    import("./micro-interactions/bookmark-button.preview").then((m) => m.BookmarkButtonPreview),
  ),
  "micro-interactions/upvote-button": dynamic(() =>
    import("./micro-interactions/upvote-button.preview").then((m) => m.UpvoteButtonPreview),
  ),
  "micro-interactions/copy-button": dynamic(() =>
    import("./micro-interactions/copy-button.preview").then((m) => m.CopyButtonPreview),
  ),
  "micro-interactions/text-morph": dynamic(() =>
    import("./micro-interactions/text-morph.preview").then((m) => m.TextMorphPreview),
  ),
  "micro-interactions/follow-button": dynamic(() =>
    import("./micro-interactions/follow-button.preview").then((m) => m.FollowButtonPreview),
  ),
  "micro-interactions/star-rating": dynamic(() =>
    import("./micro-interactions/star-rating.preview").then((m) => m.StarRatingPreview),
  ),
  "micro-interactions/add-to-cart": dynamic(() =>
    import("./micro-interactions/add-to-cart.preview").then((m) => m.AddToCartPreview),
  ),
  "micro-interactions/delete-button": dynamic(() =>
    import("./micro-interactions/delete-button.preview").then((m) => m.DeleteButtonPreview),
  ),
  "micro-interactions/download-button": dynamic(() =>
    import("./micro-interactions/download-button.preview").then((m) => m.DownloadButtonPreview),
  ),
  "micro-interactions/send-button": dynamic(() =>
    import("./micro-interactions/send-button.preview").then((m) => m.SendButtonPreview),
  ),
  "micro-interactions/refresh-button": dynamic(() =>
    import("./micro-interactions/refresh-button.preview").then((m) => m.RefreshButtonPreview),
  ),
  "micro-interactions/message-status": dynamic(() =>
    import("./micro-interactions/message-status.preview").then((m) => m.MessageStatusPreview),
  ),
  "micro-interactions/notification-bell": dynamic(() =>
    import("./micro-interactions/notification-bell.preview").then((m) => m.NotificationBellPreview),
  ),
  "micro-interactions/reaction-picker": dynamic(() =>
    import("./micro-interactions/reaction-picker.preview").then((m) => m.ReactionPickerPreview),
  ),
  "micro-interactions/share-button": dynamic(() =>
    import("./micro-interactions/share-button.preview").then((m) => m.ShareButtonPreview),
  ),
  "micro-interactions/mute-toggle": dynamic(() =>
    import("./micro-interactions/mute-toggle.preview").then((m) => m.MuteTogglePreview),
  ),
  "micro-interactions/lock-toggle": dynamic(() =>
    import("./micro-interactions/lock-toggle.preview").then((m) => m.LockTogglePreview),
  ),
  "micro-interactions/poll-vote": dynamic(() =>
    import("./micro-interactions/poll-vote.preview").then((m) => m.PollVotePreview),
  ),
  "micro-interactions/status-icon": dynamic(() =>
    import("./micro-interactions/status-icon.preview").then((m) => m.StatusIconPreview),
  ),
  "micro-interactions/confetti": dynamic(() =>
    import("./micro-interactions/confetti.preview").then((m) => m.ConfettiPreview),
  ),
  "micro-interactions/click-burst": dynamic(() =>
    import("./micro-interactions/click-burst.preview").then((m) => m.ClickBurstPreview),
  ),
  "micro-interactions/clap-button": dynamic(() =>
    import("./micro-interactions/clap-button.preview").then((m) => m.ClapButtonPreview),
  ),
  "micro-interactions/password-reveal": dynamic(() =>
    import("./micro-interactions/password-reveal.preview").then((m) => m.PasswordRevealPreview),
  ),
  "micro-interactions/task-check": dynamic(() =>
    import("./micro-interactions/task-check.preview").then((m) => m.TaskCheckPreview),
  ),
  "micro-interactions/resend-button": dynamic(() =>
    import("./micro-interactions/resend-button.preview").then((m) => m.ResendButtonPreview),
  ),
  "micro-interactions/pin-button": dynamic(() =>
    import("./micro-interactions/pin-button.preview").then((m) => m.PinButtonPreview),
  ),
  "micro-interactions/back-to-top": dynamic(() =>
    import("./micro-interactions/back-to-top.preview").then((m) => m.BackToTopPreview),
  ),
  "sounds/sound-kit": dynamic(() =>
    import("./sounds/sound-kit.preview").then((m) => m.SoundKitPreview),
  ),
  "sounds/tap-sound": dynamic(() =>
    import("./sounds/tap-sound.preview").then((m) => m.TapSoundPreview),
  ),
  "sounds/press-sound": dynamic(() =>
    import("./sounds/press-sound.preview").then((m) => m.PressSoundPreview),
  ),
  "sounds/type-sound": dynamic(() =>
    import("./sounds/type-sound.preview").then((m) => m.TypeSoundPreview),
  ),
  "sounds/select-sound": dynamic(() =>
    import("./sounds/select-sound.preview").then((m) => m.SelectSoundPreview),
  ),
  "sounds/toggle-sound": dynamic(() =>
    import("./sounds/toggle-sound.preview").then((m) => m.ToggleSoundPreview),
  ),
  "sounds/open-sound": dynamic(() =>
    import("./sounds/open-sound.preview").then((m) => m.OpenSoundPreview),
  ),
  "sounds/close-sound": dynamic(() =>
    import("./sounds/close-sound.preview").then((m) => m.CloseSoundPreview),
  ),
  "sounds/navigate-sound": dynamic(() =>
    import("./sounds/navigate-sound.preview").then((m) => m.NavigateSoundPreview),
  ),
  "sounds/success-sound": dynamic(() =>
    import("./sounds/success-sound.preview").then((m) => m.SuccessSoundPreview),
  ),
  "sounds/error-sound": dynamic(() =>
    import("./sounds/error-sound.preview").then((m) => m.ErrorSoundPreview),
  ),
  "sounds/warning-sound": dynamic(() =>
    import("./sounds/warning-sound.preview").then((m) => m.WarningSoundPreview),
  ),
  "sounds/notify-sound": dynamic(() =>
    import("./sounds/notify-sound.preview").then((m) => m.NotifySoundPreview),
  ),
  "sounds/copy-sound": dynamic(() =>
    import("./sounds/copy-sound.preview").then((m) => m.CopySoundPreview),
  ),
  "sounds/delete-sound": dynamic(() =>
    import("./sounds/delete-sound.preview").then((m) => m.DeleteSoundPreview),
  ),
  "sounds/drop-sound": dynamic(() =>
    import("./sounds/drop-sound.preview").then((m) => m.DropSoundPreview),
  ),
  "sounds/tick-sound": dynamic(() =>
    import("./sounds/tick-sound.preview").then((m) => m.TickSoundPreview),
  ),
  "sounds/bell-sound": dynamic(() =>
    import("./sounds/bell-sound.preview").then((m) => m.BellSoundPreview),
  ),
  "sounds/bubble-sound": dynamic(() =>
    import("./sounds/bubble-sound.preview").then((m) => m.BubbleSoundPreview),
  ),
  "sounds/burst-sound": dynamic(() =>
    import("./sounds/burst-sound.preview").then((m) => m.BurstSoundPreview),
  ),
  "sounds/buzz-sound": dynamic(() =>
    import("./sounds/buzz-sound.preview").then((m) => m.BuzzSoundPreview),
  ),
  "sounds/camera-sound": dynamic(() =>
    import("./sounds/camera-sound.preview").then((m) => m.CameraSoundPreview),
  ),
  "sounds/check-sound": dynamic(() =>
    import("./sounds/check-sound.preview").then((m) => m.CheckSoundPreview),
  ),
  "sounds/chime-sound": dynamic(() =>
    import("./sounds/chime-sound.preview").then((m) => m.ChimeSoundPreview),
  ),
  "sounds/coin-sound": dynamic(() =>
    import("./sounds/coin-sound.preview").then((m) => m.CoinSoundPreview),
  ),
  "sounds/collapse-sound": dynamic(() =>
    import("./sounds/collapse-sound.preview").then((m) => m.CollapseSoundPreview),
  ),
  "sounds/connect-sound": dynamic(() =>
    import("./sounds/connect-sound.preview").then((m) => m.ConnectSoundPreview),
  ),
  "sounds/disconnect-sound": dynamic(() =>
    import("./sounds/disconnect-sound.preview").then((m) => m.DisconnectSoundPreview),
  ),
  "sounds/dismiss-sound": dynamic(() =>
    import("./sounds/dismiss-sound.preview").then((m) => m.DismissSoundPreview),
  ),
  "sounds/dock-sound": dynamic(() =>
    import("./sounds/dock-sound.preview").then((m) => m.DockSoundPreview),
  ),
  "sounds/expand-sound": dynamic(() =>
    import("./sounds/expand-sound.preview").then((m) => m.ExpandSoundPreview),
  ),
  "sounds/heart-sound": dynamic(() =>
    import("./sounds/heart-sound.preview").then((m) => m.HeartSoundPreview),
  ),
  "sounds/lift-sound": dynamic(() =>
    import("./sounds/lift-sound.preview").then((m) => m.LiftSoundPreview),
  ),
  "sounds/lock-sound": dynamic(() =>
    import("./sounds/lock-sound.preview").then((m) => m.LockSoundPreview),
  ),
  "sounds/ping-sound": dynamic(() =>
    import("./sounds/ping-sound.preview").then((m) => m.PingSoundPreview),
  ),
  "sounds/pop-sound": dynamic(() =>
    import("./sounds/pop-sound.preview").then((m) => m.PopSoundPreview),
  ),
  "sounds/receive-sound": dynamic(() =>
    import("./sounds/receive-sound.preview").then((m) => m.ReceiveSoundPreview),
  ),
  "sounds/refresh-sound": dynamic(() =>
    import("./sounds/refresh-sound.preview").then((m) => m.RefreshSoundPreview),
  ),
  "sounds/reveal-sound": dynamic(() =>
    import("./sounds/reveal-sound.preview").then((m) => m.RevealSoundPreview),
  ),
  "sounds/send-sound": dynamic(() =>
    import("./sounds/send-sound.preview").then((m) => m.SendSoundPreview),
  ),
  "sounds/shutter-sound": dynamic(() =>
    import("./sounds/shutter-sound.preview").then((m) => m.ShutterSoundPreview),
  ),
  "sounds/snap-sound": dynamic(() =>
    import("./sounds/snap-sound.preview").then((m) => m.SnapSoundPreview),
  ),
  "sounds/star-sound": dynamic(() =>
    import("./sounds/star-sound.preview").then((m) => m.StarSoundPreview),
  ),
  "sounds/swipe-sound": dynamic(() =>
    import("./sounds/swipe-sound.preview").then((m) => m.SwipeSoundPreview),
  ),
  "sounds/switch-sound": dynamic(() =>
    import("./sounds/switch-sound.preview").then((m) => m.SwitchSoundPreview),
  ),
  "sounds/timer-sound": dynamic(() =>
    import("./sounds/timer-sound.preview").then((m) => m.TimerSoundPreview),
  ),
  "sounds/trash-sound": dynamic(() =>
    import("./sounds/trash-sound.preview").then((m) => m.TrashSoundPreview),
  ),
  "sounds/unlock-sound": dynamic(() =>
    import("./sounds/unlock-sound.preview").then((m) => m.UnlockSoundPreview),
  ),
  "sounds/whisper-sound": dynamic(() =>
    import("./sounds/whisper-sound.preview").then((m) => m.WhisperSoundPreview),
  ),
  "blocks/card-dealer": dynamic(() =>
    import("./blocks/card-dealer.preview").then((m) => m.CardDealerPreview),
  ),
  "blocks/bloom-menu": dynamic(() =>
    import("./blocks/bloom-menu.preview").then((m) => m.BloomMenuPreview),
  ),
  "blocks/receipt-printer": dynamic(() =>
    import("./blocks/receipt-printer.preview").then((m) => m.ReceiptPrinterPreview),
  ),
  "blocks/liquid-action-menu": dynamic(() =>
    import("./blocks/liquid-action-menu.preview").then((m) => m.LiquidActionMenuPreview),
  ),
  "blocks/expandable-action-bar": dynamic(() =>
    import("./blocks/expandable-action-bar.preview").then((m) => m.ExpandableActionBarPreview),
  ),
  "blocks/overflow-actions": dynamic(() =>
    import("./blocks/overflow-actions.preview").then((m) => m.OverflowActionsPreview),
  ),
  "blocks/ribbon-dock": dynamic(() =>
    import("./blocks/ribbon-dock.preview").then((m) => m.RibbonDockPreview),
  ),
  "blocks/expandable-tabs": dynamic(() =>
    import("./blocks/expandable-tabs.preview").then((m) => m.ExpandableTabsPreview),
  ),
  "blocks/morphing-tabs": dynamic(() =>
    import("./blocks/morphing-tabs.preview").then((m) => m.MorphingTabsPreview),
  ),
  "blocks/swipe-deck": dynamic(() =>
    import("./blocks/swipe-deck.preview").then((m) => m.SwipeDeckPreview),
  ),
  "blocks/swipeable-list": dynamic(() =>
    import("./blocks/swipeable-list.preview").then((m) => m.SwipeableListPreview),
  ),
  "blocks/file-upload": dynamic(() =>
    import("./blocks/file-upload.preview").then((m) => m.FileUploadPreview),
  ),
  "blocks/attachment-upload": dynamic(() =>
    import("./blocks/attachment-upload.preview").then(
      (m) => m.AttachmentUploadPreview,
    ),
  ),
  "blocks/prediction-market-card": dynamic(() =>
    import("./blocks/prediction-market-card.preview").then(
      (m) => m.PredictionMarketCardPreview,
    ),
  ),
  "blocks/prediction-market": dynamic(() =>
    import("./blocks/prediction-market.preview").then(
      (m) => m.PredictionMarketPreview,
    ),
  ),
  "blocks/wallet-card": dynamic(() =>
    import("./blocks/wallet-card.preview").then((m) => m.WalletCardPreview),
  ),
  "blocks/availability-scheduler": dynamic(() =>
    import("./blocks/availability-scheduler.preview").then(
      (m) => m.AvailabilitySchedulerPreview,
    ),
  ),
  "blocks/flight-seat-map": dynamic(() =>
    import("./blocks/flight-seat-map.preview").then(
      (m) => m.FlightSeatMapPreview,
    ),
  ),
  "motion/table": dynamic(() =>
    import("./motion/table.preview").then((m) => m.TablePreview),
  ),
  "motion/table-editable": dynamic(() =>
    import("./motion/table-editable.preview").then(
      (m) => m.TableEditablePreview,
    ),
  ),
  "motion/table-async": dynamic(() =>
    import("./motion/table-async.preview").then((m) => m.TableAsyncPreview),
  ),
  "motion/bouncy-accordion": dynamic(() =>
    import("./motion/bouncy-accordion.preview").then(
      (m) => m.BouncyAccordionPreview,
    ),
  ),
  "motion/tilt-card": dynamic(() =>
    import("./motion/tilt-card.preview").then((m) => m.TiltCardPreview),
  ),
  "motion/marquee": dynamic(() =>
    import("./motion/marquee.preview").then((m) => m.MarqueePreview),
  ),
  "motion/text-animation": dynamic(() =>
    import("./motion/text-animation.preview").then((m) => m.TextAnimationPreview),
  ),
  "motion/text-scramble": dynamic(() =>
    import("./motion/text-scramble.preview").then(
      (m) => m.TextScramblePreview,
    ),
  ),
  "motion/text-shimmer": dynamic(() =>
    import("./motion/text-shimmer.preview").then((m) => m.TextShimmerPreview),
  ),
  "motion/chromatic-text-reveal": dynamic(() =>
    import("./motion/chromatic-text-reveal.preview").then(
      (m) => m.ChromaticTextRevealPreview,
    ),
  ),
  "motion/number": dynamic(() =>
    import("./motion/number.preview").then((m) => m.NumberPreview),
  ),
  "motion/animated-number": dynamic(() =>
    import("./motion/animated-number.preview").then((m) => m.AnimatedNumberPreview),
  ),
  "motion/number-ticker": dynamic(() =>
    import("./motion/number-ticker.preview").then((m) => m.NumberTickerPreview),
  ),
  "charts/dot-histogram": dynamic(() =>
    import("./charts/dot-histogram.preview").then((m) => m.DotHistogramPreview),
  ),
  "charts/treemap": dynamic(() =>
    import("./charts/treemap.preview").then((m) => m.TreemapPreview),
  ),
  "charts/volume-profile": dynamic(() =>
    import("./charts/volume-profile.preview").then((m) => m.VolumeProfilePreview),
  ),
  "charts/status-bar": dynamic(() =>
    import("./charts/status-bar.preview").then((m) => m.StatusBarPreview),
  ),
  "charts/composition-chart": dynamic(() =>
    import("./charts/composition-chart.preview").then((m) => m.CompositionChartPreview),
  ),
  "charts/funnel-chart": dynamic(() =>
    import("./charts/funnel-chart.preview").then((m) => m.FunnelChartPreview),
  ),
  "charts/liquidity-heatmap": dynamic(() =>
    import("./charts/liquidity-heatmap.preview").then((m) => m.LiquidityHeatmapPreview),
  ),
  "charts/bump-chart": dynamic(() =>
    import("./charts/bump-chart.preview").then((m) => m.BumpChartPreview),
  ),
  "charts/candlestick-chart": dynamic(() =>
    import("./charts/candlestick-chart.preview").then((m) => m.CandlestickChartPreview),
  ),
  "charts/line-chart": dynamic(() =>
    import("./charts/line-chart.preview").then((m) => m.LineChartPreview),
  ),
  "charts/bar-chart": dynamic(() =>
    import("./charts/bar-chart.preview").then((m) => m.BarChartPreview),
  ),
  "charts/sparkline": dynamic(() =>
    import("./charts/sparkline.preview").then((m) => m.SparklinePreview),
  ),
  "charts/sankey-chart": dynamic(() =>
    import("./charts/sankey-chart.preview").then((m) => m.SankeyChartPreview),
  ),
  "charts/donut-chart": dynamic(() =>
    import("./charts/donut-chart.preview").then((m) => m.DonutChartPreview),
  ),
  "charts/order-book": dynamic(() =>
    import("./charts/order-book.preview").then((m) => m.OrderBookPreview),
  ),
  "charts/heat-calendar": dynamic(() =>
    import("./charts/heat-calendar.preview").then((m) => m.HeatCalendarPreview),
  ),
  "charts/returns-calendar": dynamic(() =>
    import("./charts/returns-calendar.preview").then(
      (m) => m.ReturnsCalendarPreview,
    ),
  ),
  "charts/price-target-fan": dynamic(() =>
    import("./charts/price-target-fan.preview").then(
      (m) => m.PriceTargetFanPreview,
    ),
  ),
  "motion/digit-swap": dynamic(() =>
    import("./motion/digit-swap.preview").then((m) => m.DigitSwapPreview),
  ),
  "motion/animated-badge": dynamic(() =>
    import("./motion/animated-badge.preview").then((m) => m.AnimatedBadgePreview),
  ),
  "motion/animated-toast-stack": dynamic(() =>
    import("./motion/animated-toast-stack.preview").then((m) => m.AnimatedToastStackPreview),
  ),
  "motion/action-swap": dynamic(() =>
    import("./motion/action-swap.preview").then((m) => m.ActionSwapPreview),
  ),
  "motion/action-swap-blur": dynamic(() =>
    import("./motion/action-swap-blur.preview").then((m) => m.ActionSwapBlurPreview),
  ),
  "motion/action-swap-roll": dynamic(() =>
    import("./motion/action-swap-roll.preview").then((m) => m.ActionSwapRollPreview),
  ),
  "motion/action-swap-cascade": dynamic(() =>
    import("./motion/action-swap-cascade.preview").then((m) => m.ActionSwapCascadePreview),
  ),
  "motion/bottom-sheet": dynamic(() =>
    import("./motion/bottom-sheet.preview").then((m) => m.BottomSheetPreview),
  ),
  "motion/pull-to-refresh": dynamic(() =>
    import("./motion/pull-to-refresh.preview").then(
      (m) => m.PullToRefreshPreview,
    ),
  ),
  "motion/tabs": dynamic(() =>
    import("./motion/tabs.preview").then((m) => m.TabsPreview),
  ),
  "motion/switch": dynamic(() =>
    import("./motion/switch.preview").then((m) => m.SwitchPreview),
  ),
  "motion/input": dynamic(() =>
    import("./motion/input.preview").then((m) => m.InputPreview),
  ),
  "motion/select": dynamic(() =>
    import("./motion/select.preview").then((m) => m.SelectPreview),
  ),
  "motion/select-morph": dynamic(() =>
    import("./motion/select-morph.preview").then((m) => m.SelectMorphPreview),
  ),
  "motion/combobox": dynamic(() =>
    import("./motion/combobox.preview").then((m) => m.ComboboxPreview),
  ),
  "motion/multi-select": dynamic(() =>
    import("./motion/multi-select.preview").then((m) => m.MultiSelectPreview),
  ),
  "motion/checkbox": dynamic(() =>
    import("./motion/checkbox.preview").then((m) => m.CheckboxPreview),
  ),
  "motion/checkbox-description": dynamic(() =>
    import("./motion/checkbox-description.preview").then((m) => m.CheckboxDescriptionPreview),
  ),
  "motion/radio": dynamic(() =>
    import("./motion/radio.preview").then((m) => m.RadioPreview),
  ),
  "motion/radio-description": dynamic(() =>
    import("./motion/radio-description.preview").then((m) => m.RadioDescriptionPreview),
  ),
  "motion/radio-required": dynamic(() =>
    import("./motion/radio-required.preview").then((m) => m.RadioRequiredPreview),
  ),
  "blocks/otp-input": dynamic(() =>
    import("./blocks/otp-input.preview").then((m) => m.OTPInputPreview),
  ),
  "blocks/signup-form": dynamic(() =>
    import("./blocks/signup-form.preview").then((m) => m.SignUpFormPreview),
  ),
  "blocks/not-found-glitch": dynamic(() =>
    import("./blocks/not-found-glitch.preview").then((m) => m.NotFoundGlitchPreview),
  ),
  "blocks/not-found-magnetic": dynamic(() =>
    import("./blocks/not-found-magnetic.preview").then((m) => m.NotFoundMagneticPreview),
  ),
  "blocks/not-found-spotlight": dynamic(() =>
    import("./blocks/not-found-spotlight.preview").then((m) => m.NotFoundSpotlightPreview),
  ),
  "blocks/not-found-stacked": dynamic(() =>
    import("./blocks/not-found-stacked.preview").then((m) => m.NotFoundStackedPreview),
  ),
  "blocks/not-found-terminal": dynamic(() =>
    import("./blocks/not-found-terminal.preview").then((m) => m.NotFoundTerminalPreview),
  ),
  "motion/drawer": dynamic(() =>
    import("./motion/drawer.preview").then((m) => m.DrawerPreview),
  ),
  "motion/shared-layout-bg": dynamic(() =>
    import("./motion/shared-layout-bg.preview").then((m) => m.SharedLayoutBgPreview),
  ),
  "motion/bounce-sidebar": dynamic(() =>
    import("./motion/bounce-sidebar.preview").then(
      (m) => m.BounceSidebarPreview,
    ),
  ),
  "motion/animated-sidebar": dynamic(() =>
    import("./motion/animated-sidebar.preview").then(
      (m) => m.AnimatedSidebarPreview,
    ),
  ),
  "motion/file-tree": dynamic(() =>
    import("./motion/file-tree.preview").then((m) => m.FileTreePreview),
  ),
  "motion/preview-rail": dynamic(() =>
    import("./motion/preview-rail.preview").then(
      (m) => m.PreviewRailPreview,
    ),
  ),
  "motion/arc-dock": dynamic(() =>
    import("./motion/arc-dock.preview").then((m) => m.ArcDockPreview),
  ),
  "motion/volvelle": dynamic(() =>
    import("./motion/volvelle.preview").then((m) => m.VolvellePreview),
  ),
  "motion/dock": dynamic(() =>
    import("./motion/dock.preview").then((m) => m.DockPreview),
  ),
  "motion/tooltip": dynamic(() =>
    import("./motion/tooltip.preview").then((m) => m.TooltipPreview),
  ),
  "motion/tooltip-toolbar": dynamic(() =>
    import("./motion/tooltip-toolbar.preview").then((m) => m.TooltipToolbarPreview),
  ),
  "motion/context-menu": dynamic(() =>
    import("./motion/context-menu.preview").then((m) => m.ContextMenuPreview),
  ),
  "motion/popover": dynamic(() =>
    import("./motion/popover.preview").then((m) => m.PopoverPreview),
  ),
  "motion/popover-morph": dynamic(() =>
    import("./motion/popover-morph.preview").then((m) => m.MorphPopoverPreview),
  ),
  "motion/morphing-modal": dynamic(() =>
    import("./motion/morphing-modal.preview").then((m) => m.MorphingModalPreview),
  ),
  "motion/center-morph-modal": dynamic(() =>
    import("./motion/center-morph-modal.preview").then(
      (m) => m.CenterMorphModalPreview,
    ),
  ),
  "motion/text-reveal": dynamic(() =>
    import("./motion/text-reveal.preview").then((m) => m.TextRevealPreview),
  ),
  "motion/text-cascade": dynamic(() =>
    import("./motion/text-cascade.preview").then((m) => m.TextCascadePreview),
  ),
  "motion/button": dynamic(() =>
    import("./motion/button-base.preview").then((m) => m.ButtonBasePreview),
  ),
  "motion/button-base": dynamic(() =>
    import("./motion/button-base.preview").then((m) => m.ButtonBasePreview),
  ),
  "motion/button-stateful": dynamic(() =>
    import("./motion/button-stateful.preview").then((m) => m.ButtonStatefulPreview),
  ),
  "motion/button-magnetic": dynamic(() =>
    import("./motion/button-magnetic.preview").then((m) => m.ButtonMagneticPreview),
  ),
  "motion/button-metallic": dynamic(() =>
    import("./motion/button-metallic.preview").then(
      (m) => m.ButtonMetallicPreview,
    ),
  ),
  "motion/expandable-control": dynamic(() =>
    import("./motion/expandable-control.preview").then(
      (m) => m.ExpandableControlPreview,
    ),
  ),
  "motion/adaptive-stepper": dynamic(() =>
    import("./motion/adaptive-stepper.preview").then(
      (m) => m.AdaptiveStepperPreview,
    ),
  ),
  "motion/expanding-arrow-button": dynamic(() =>
    import("./motion/expanding-arrow-button.preview").then(
      (m) => m.ExpandingArrowButtonPreview,
    ),
  ),
  "motion/hold-action-button": dynamic(() =>
    import("./motion/hold-action-button.preview").then(
      (m) => m.HoldActionButtonPreview,
    ),
  ),
  "motion/slide-action-button": dynamic(() =>
    import("./motion/slide-action-button.preview").then(
      (m) => m.SlideActionButtonPreview,
    ),
  ),
  "motion/theme-toggle": dynamic(() =>
    import("./motion/theme-toggle.preview").then((m) => m.ThemeTogglePreview),
  ),
  "motion/wave-reveal": dynamic(() =>
    import("./motion/wave-reveal.preview").then((m) => m.WaveRevealPreview),
  ),
  "motion/particle-morph": dynamic(() =>
    import("./motion/particle-morph.preview").then((m) => m.ParticleMorphPreview),
  ),
  "motion/split-flap": dynamic(() =>
    import("./motion/split-flap.preview").then((m) => m.SplitFlapPreview),
  ),
  "motion/qr-code": dynamic(() =>
    import("./motion/qr-code.preview").then((m) => m.QrCodePreview),
  ),
  "motion/smooth-scroll": dynamic(() =>
    import("./motion/smooth-scroll.preview").then((m) => m.SmoothScrollPreview),
  ),
  "motion/scroll-progress": dynamic(() =>
    import("./motion/scroll-progress.preview").then((m) => m.ScrollProgressPreview),
  ),
  "motion/parallax": dynamic(() =>
    import("./motion/parallax.preview").then((m) => m.ParallaxPreview),
  ),
  "motion/scroll-to": dynamic(() =>
    import("./motion/scroll-to.preview").then((m) => m.ScrollToPreview),
  ),
  "motion/scroll-reveal": dynamic(() =>
    import("./motion/scroll-reveal.preview").then((m) => m.ScrollRevealPreview),
  ),
  "motion/range-slider": dynamic(() =>
    import("./motion/range-slider.preview").then((m) => m.RangeSliderPreview),
  ),
  "motion/range-slider-inline": dynamic(() =>
    import("./motion/range-slider-inline.preview").then((m) => m.InlineSliderPreview),
  ),
  "motion/range-slider-fluid": dynamic(() =>
    import("./motion/range-slider-fluid.preview").then(
      (m) => m.RangeSliderFluidPreview,
    ),
  ),
  "motion/range-slider-wave": dynamic(() =>
    import("./motion/range-slider-wave.preview").then(
      (m) => m.RangeSliderWavePreview,
    ),
  ),
  "motion/range-slider-bubble": dynamic(() =>
    import("./motion/range-slider-bubble.preview").then(
      (m) => m.RangeSliderBubblePreview,
    ),
  ),
  "motion/range-slider-ruler": dynamic(() =>
    import("./motion/range-slider-ruler.preview").then(
      (m) => m.RangeSliderRulerPreview,
    ),
  ),
  "motion/wheel-picker": dynamic(() =>
    import("./motion/wheel-picker.preview").then((m) => m.WheelPickerPreview),
  ),
  "motion/shader-background": dynamic(() =>
    import("./motion/shader-background.preview").then(
      (m) => m.ShaderBackgroundPreview,
    ),
  ),
  "motion/cylinder-carousel": dynamic(() =>
    import("./motion/cylinder-carousel.preview").then(
      (m) => m.CylinderCarouselPreview,
    ),
  ),
  "motion/loader": dynamic(() =>
    import("./motion/loader.preview").then((m) => m.LoaderPreview),
  ),
};

export function getPreview(category: string, slug: string) {
  return previews[`${category}/${slug}`];
}
