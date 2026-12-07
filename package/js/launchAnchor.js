// Which element the panel opens by.
//
// Normally that is the launcher the host app registered, and nothing here is
// involved. The "dock" and "radial" skins are the exception: they stand the
// host's button down and bring their own (the edge strip, the ring's centre),
// so the panel has to be positioned against THAT element instead.
//
// This matters more than it looks. sap.m.Popover positions itself against its
// opener and then keeps watching it: an opener with no box gives it nothing to
// align to, and one that disappears while the popover is open makes UI5 close
// the popover again within a few frames. Both read to the user as "the button
// does nothing" - the panel really does open, and is gone before the next
// paint. So a skin that owns the launcher registers its own anchor here, and
// keeps that element in the layout for as long as the panel is open.

let _anchor = null;

export const setLaunchAnchor = (el) => {
    _anchor = el || null;
};

// Null unless a skin has registered one AND it is still in the document, so a
// stale anchor from an unmounted skin can never be handed to openBy.
export const launchAnchor = () =>
    (_anchor && _anchor.isConnected ? _anchor : null);
