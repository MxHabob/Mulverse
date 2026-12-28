<script lang="ts">
import { page } from "$app/state";
import PostEditor from "#lib/features/editorial/post-editor.svelte";
</script>

<PostEditor postId={page.params.postId} />
