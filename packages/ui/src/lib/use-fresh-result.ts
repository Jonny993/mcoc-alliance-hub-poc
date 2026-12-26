"use client";

import { useState } from "react";

/**
 * The result of a form action, for a dialog whose state lives outside its content: once the dialog
 * closes the result is forgotten, so reopening it never shows the previous error.
 */
export function useFreshResult<T>(result: T, open: boolean, initial: T): T {
  const [seen, setSeen] = useState(initial);
  if (!open && seen !== result) setSeen(result);
  return result === seen ? initial : result;
}
