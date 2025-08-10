"use client"

import type * as React from "react"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select"

interface FormFieldProps {
  label: string
  error?: string
  required?: boolean
  className?: string
  children?: React.ReactNode
}

export function FormField({ label, error, required, className, children }: FormFieldProps) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label className={cn(error && "text-destructive")}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      {children}
      {error && (
        <p className="text-sm text-destructive font-medium" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  required?: boolean
}

export function FormInput({ label, error, required, className, ...props }: FormInputProps) {
  return (
    <FormField label={label} error={error} required={required}>
      <Input className={cn(error && "border-destructive focus-visible:ring-destructive", className)} {...props} />
    </FormField>
  )
}

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  required?: boolean
}

export function FormTextarea({ label, error, required, className, ...props }: FormTextareaProps) {
  return (
    <FormField label={label} error={error} required={required}>
      <Textarea className={cn(error && "border-destructive focus-visible:ring-destructive", className)} {...props} />
    </FormField>
  )
}

interface FormSelectProps {
  label: string
  error?: string
  required?: boolean
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  children: React.ReactNode
}

export function FormSelect({
  label,
  error,
  required,
  value,
  onValueChange,
  placeholder,
  disabled,
  children,
}: FormSelectProps) {
  return (
    <FormField label={label} error={error} required={required}>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger className={cn(error && "border-destructive focus-visible:ring-destructive")}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </FormField>
  )
}
