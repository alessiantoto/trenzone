"use client";

import React from "react";
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing-config";

const { Link: BaseLink } = createNavigation(routing);

type BaseLinkProps = React.ComponentProps<typeof BaseLink>;

export const Link = React.forwardRef<HTMLAnchorElement, BaseLinkProps>(
  function PrefetchDisabledLink({ prefetch = false, ...props }, ref) {
    return <BaseLink ref={ref} prefetch={prefetch} {...props} />;
  },
);

Link.displayName = "PrefetchDisabledLink";
