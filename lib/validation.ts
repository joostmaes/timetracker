export interface ValidationRule {
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  pattern?: RegExp
  custom?: (value: any) => string | null
}

export interface ValidationRules {
  [key: string]: ValidationRule
}

export interface ValidationErrors {
  [key: string]: string
}

export function validateField(value: any, rules: ValidationRule): string | null {
  // Required validation
  if (rules.required && (!value || (typeof value === "string" && value.trim() === ""))) {
    return "This field is required"
  }

  // Skip other validations if field is empty and not required
  if (!value || (typeof value === "string" && value.trim() === "")) {
    return null
  }

  // String validations
  if (typeof value === "string") {
    if (rules.minLength && value.length < rules.minLength) {
      return `Must be at least ${rules.minLength} characters`
    }
    if (rules.maxLength && value.length > rules.maxLength) {
      return `Must be no more than ${rules.maxLength} characters`
    }
    if (rules.pattern && !rules.pattern.test(value)) {
      return "Invalid format"
    }
  }

  // Number validations
  if (typeof value === "number") {
    if (rules.min !== undefined && value < rules.min) {
      return `Must be at least ${rules.min}`
    }
    if (rules.max !== undefined && value > rules.max) {
      return `Must be no more than ${rules.max}`
    }
  }

  // Custom validation
  if (rules.custom) {
    return rules.custom(value)
  }

  return null
}

export function validateForm(data: any, rules: ValidationRules): ValidationErrors {
  const errors: ValidationErrors = {}

  for (const [field, rule] of Object.entries(rules)) {
    const error = validateField(data[field], rule)
    if (error) {
      errors[field] = error
    }
  }

  return errors
}

export function hasErrors(errors: ValidationErrors): boolean {
  return Object.keys(errors).length > 0
}

// Common validation rules
export const commonRules = {
  email: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    custom: (value: string) => {
      if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return "Please enter a valid email address"
      }
      return null
    },
  },
  positiveNumber: {
    min: 0.01,
    custom: (value: number) => {
      if (value !== undefined && value <= 0) {
        return "Must be greater than 0"
      }
      return null
    },
  },
  hourlyRate: {
    min: 0,
    max: 10000,
    custom: (value: number) => {
      if (value !== undefined && value < 0) {
        return "Hourly rate cannot be negative"
      }
      if (value !== undefined && value > 10000) {
        return "Hourly rate seems too high"
      }
      return null
    },
  },
  hours: {
    min: 0.25,
    max: 24,
    custom: (value: number) => {
      if (value !== undefined && value < 0.25) {
        return "Minimum 0.25 hours (15 minutes)"
      }
      if (value !== undefined && value > 24) {
        return "Cannot exceed 24 hours per day"
      }
      return null
    },
  },
}
