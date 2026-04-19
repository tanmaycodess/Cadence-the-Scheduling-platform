import { FeedbackSkeleton } from "@/components/Feedback/Skeleton";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import "../app/globals.css"; 

const meta = {
  title: "Feedback/Skeleton",
  component: FeedbackSkeleton,
  tags: ["autodocs"],
} satisfies Meta<typeof FeedbackSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = {
  args: {
    className: "h-40 w-40",
  },
};

export const Card: Story = {
  args: {
    className: "h-24 w-full rounded-xl",
  },
};

export const Avatar: Story = {
  args: {
    className: "h-12 w-12 rounded-full",
  },
};
