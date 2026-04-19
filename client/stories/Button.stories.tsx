import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "../components/Button";
import "../app/globals.css"; 

const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: "Book now",
    variant: "primary",
  },
};

export const Secondary: Story = {
  args: {
    children: "Learn more",
    variant: "secondary",
  },
};

export const Disabled: Story = {
  args: {
    children: "Unavailable",
    disabled: true,
  },
};
