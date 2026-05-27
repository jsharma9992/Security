"use client"

import { cn } from "@/lib/utils"

type TColorProp = string | string[]

interface ShineBorderProps {
  borderRadius?: number
  borderWidth?: number
  duration?: number
  color?: TColorProp
  className?: string
  children: React.ReactNode
  style?: React.CSSProperties
}

/**
 * @name Shine Border
 * @description It is an animated background border effect component with easy to use and configurable props.
 * @param borderRadius defines the radius of the border.
 * @param borderWidth defines the width of the border.
 * @param duration defines the animation duration to be applied on the shining border
 * @param color a string or string array to define border color.
 * @param className defines the class name to be applied to the component
 * @param children contains react node elements.
 */
export function ShineBorder({
  borderRadius = 8,
  borderWidth = 1,
  duration = 14,
  color = "#000000",
  className,
  children,
  style,
}: ShineBorderProps) {
  const vars: React.CSSProperties = {
    "--border-width": `${borderWidth}px`,
    "--border-radius": `${borderRadius}px`,
    "--duration": `${duration}s`,
    "--background-radial-gradient": `radial-gradient(transparent, transparent, ${color instanceof Array ? color.join(",") : color}, transparent, transparent)`,
  } as React.CSSProperties

  return (
    <div className={cn("shine-border", className)} style={{ ...vars, ...style }}>
      <div className="shine-border-inner">{children}</div>
    </div>
  )
}
