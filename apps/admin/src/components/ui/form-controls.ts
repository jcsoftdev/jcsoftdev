import type { AnyFieldApi } from '@tanstack/react-form';
import type { ChangeEvent } from 'react';

type TextControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function textControl(field: AnyFieldApi) {
  return {
    name: field.name,
    value: field.state.value as string,
    onBlur: field.handleBlur,
    onChange: (event: ChangeEvent<TextControl>) => field.handleChange(event.target.value),
  };
}

export function dateControl(field: AnyFieldApi) {
  return {
    name: field.name,
    value: field.state.value as string,
    onBlur: field.handleBlur,
    onValueChange: (value: string) => field.handleChange(value),
    locale: 'en-GB',
  };
}
