import React from 'react';

export interface GrapesStoredDocument {
  gjs: true;
  html: string;
  css: string;
  components?: any[];
  styles?: any[];
  assets?: any[];
}

export type GrapesBreakpoint = 'base' | 'tablet' | 'mobile';

export interface ResponsiveStyleMap {
  base: Record<string, string | number>;
  tablet: Record<string, string | number>;
  mobile: Record<string, string | number>;
}

export interface GrapesOption {
  label: string;
  value: string | number | boolean;
}

export interface GrapesBaseField {
  label?: string;
}

export interface GrapesTextField extends GrapesBaseField {
  type: 'text';
  placeholder?: string;
}

export interface GrapesTextareaField extends GrapesBaseField {
  type: 'textarea';
  placeholder?: string;
}

export interface GrapesNumberField extends GrapesBaseField {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}

export interface GrapesSelectField extends GrapesBaseField {
  type: 'select';
  options: GrapesOption[];
}

export interface GrapesRadioField extends GrapesBaseField {
  type: 'radio';
  options: GrapesOption[];
}

export interface GrapesSlotField extends GrapesBaseField {
  type: 'slot';
  allow?: string[];
  disallow?: string[];
}

export interface GrapesObjectField extends GrapesBaseField {
  type: 'object';
  objectFields: Record<string, BlockField>;
}

export interface GrapesArrayField extends GrapesBaseField {
  type: 'array';
  arrayFields: Record<string, BlockField>;
  defaultItemProps?: Record<string, any> | ((index: number) => Record<string, any>);
  getItemSummary?: (item: any, index?: number) => string;
  max?: number;
  min?: number;
}

export interface GrapesCustomField<T = any> extends GrapesBaseField {
  type: 'custom';
  render: (props: {
    field: GrapesCustomField<T>;
    name: string;
    value: T;
    onChange: (value: T) => void;
    readOnly?: boolean;
  }) => React.ReactElement;
}

export type BlockField =
  | GrapesTextField
  | GrapesTextareaField
  | GrapesNumberField
  | GrapesSelectField
  | GrapesRadioField
  | GrapesSlotField
  | GrapesObjectField
  | GrapesArrayField
  | GrapesCustomField<any>;

export type CustomField<T = any> = GrapesCustomField<T>;

export interface BuilderRenderContext {
  isEditing?: boolean;
  metadata?: Record<string, any>;
  dragRef?: any;
  renderDropZone?: (opts: { zone: string; allow?: string[]; disallow?: string[]; className?: string }) => React.ReactNode;
}

export interface ComponentConfig<Props extends Record<string, any> = Record<string, any>> {
  label?: string;
  inline?: boolean;
  fields?: Record<string, BlockField | any>;
  defaultProps?: Partial<Props> & Record<string, any>;
  resolveFields?: (data: any, params?: any) => Record<string, BlockField | any>;
  resolveData?: (data: any, params?: any) => any;
  render: (props: Props & {
    id?: string;
    puck?: BuilderRenderContext;
    [key: string]: any;
  }) => React.ReactElement | null;
}

export interface BuilderCategory {
  title?: string;
  components?: string[];
  defaultExpanded?: boolean;
  visible?: boolean;
}

export interface Config<Components extends Record<string, any> = Record<string, any>> {
  root?: {
    label?: string;
    fields?: Record<string, BlockField | any>;
    defaultProps?: Record<string, any>;
    render: (props: any) => React.ReactElement | null;
  };
  categories?: Record<string, BuilderCategory>;
  components: Record<string, ComponentConfig<any>>;
}

export interface ViewportConfig {
  width: number | string;
  height?: number | string;
  label?: string;
  icon?: React.ReactNode;
}

export type Viewports = ViewportConfig[];

export interface BuilderBlockSpec {
  id: string;
  label: string;
  category: string;
  content: string | Record<string, any>;
  media?: string;
}
