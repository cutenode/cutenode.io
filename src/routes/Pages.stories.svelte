<script module lang="ts">
	import { defineMeta } from '@storybook/sveltekit';
	import { link } from '@storybook/sveltekit/navigation.mock';
	import { expect, userEvent, within } from 'storybook/test';
	import { page } from '$app/state';
	import { ACTIVE_GROUP, ARCHIVED_GROUP, TANGLED_GROUP } from '#lib/fixtures.ts';
	import ErrorPage from './+error.svelte';
	import Layout from './+layout.svelte';
	import IndexPage from './+page.svelte';

	const { Story } = defineMeta({ title: 'Pages/Index and errors' });
</script>

<Story
	name="Index"
	asChild
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole('heading', { level: 1 })).toBeVisible();
		await expect(canvas.getAllByRole('heading', { level: 2 }).map((heading) => heading.id)).toEqual([
			'active-heading',
			'tangled-heading',
			'archived-heading'
		]);
		await expect(canvas.getByRole('link', { name: 'skip to content' })).toHaveAttribute('href', '#main');
	}}
>
	<Layout params={{}} data={{}}>
		<IndexPage data={{ groups: [ACTIVE_GROUP, TANGLED_GROUP, ARCHIVED_GROUP], prefetchStats: false }} params={{}} form={undefined} />
	</Layout>
</Story>

<Story
	name="Index, active only"
	asChild
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole('heading', { level: 2, name: /tangled/ })).toBeNull();
	}}
>
	<IndexPage data={{ groups: [ACTIVE_GROUP], prefetchStats: false }} params={{}} form={undefined} />
</Story>

<Story
	name="Index, empty"
	asChild
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText(/no projects yet/)).toBeVisible();
	}}
>
	<IndexPage data={{ groups: [], prefetchStats: false }} params={{}} form={undefined} />
</Story>

<Story
	name="Not found"
	asChild
	beforeEach={() => {
		page.status = 404;
	}}
	play={async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const allProjects = canvas.getByRole('link', { name: 'see all projects' });

		await expect(canvas.getByRole('heading', { level: 1, name: 'nothing lives here' })).toBeVisible();
		await expect(allProjects).toHaveAttribute('href', '/');
		await userEvent.click(allProjects);
		await expect(link).toHaveBeenCalledWith('/', expect.anything());
	}}
>
	<Layout params={{}} data={{}}>
		<ErrorPage />
	</Layout>
</Story>

<Story
	name="Error"
	asChild
	beforeEach={() => {
		page.status = 500;
	}}
	play={async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole('heading', { level: 1, name: 'something broke' })).toBeVisible();
	}}
>
	<ErrorPage />
</Story>
