import * as React from 'react';
import {Slot} from '@radix-ui/react-slot';
import {cva, type VariantProps} from 'class-variance-authority';
import {cn} from '../../lib/utils';

export const buttonVariants=cva('btn',{variants:{variant:{primary:'btn-primary',outline:'btn-outline',ghost:'btn-ghost',danger:'btn-danger'}},defaultVariants:{variant:'primary'}});
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>,VariantProps<typeof buttonVariants>{asChild?:boolean}
export const Button=React.forwardRef<HTMLButtonElement,ButtonProps>(({className,variant,asChild=false,...props},ref)=>{
  const Component=asChild?Slot:'button';
  return <Component className={cn(buttonVariants({variant}),className)} ref={ref} {...props}/>;
});
Button.displayName='Button';
