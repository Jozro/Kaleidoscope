import { createFileRoute,redirect } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { getAccount,getFeed } from '@/lib/social.functions';
import { FeedView } from '@/components/social/FeedView';
import { pageHead } from '@/lib/page-head';
export const Route=createFileRoute('/_authenticated/moderation')({
 beforeLoad:async()=>{const a=await getAccount();if(a.role!=='ADMIN'||a.blocked)throw redirect({to:'/feed'});},
 loader:async({context})=>{await context.queryClient.ensureQueryData({queryKey:['feed',context.userId,0,true],queryFn:()=>getFeed({data:{offset:0,moderation:true}})});},
 head:()=>pageHead('Moderación de contenido'),component:Moderation,
 errorComponent:()=> <div className="p-8">No se pudo abrir la moderación. Comprueba tus permisos.</div>,notFoundComponent:()=> <p className="p-8">Página no encontrada.</p>,
});
function Moderation(){const {userId}=Route.useRouteContext();const {data:a}=useSuspenseQuery({queryKey:['account',userId],queryFn:()=>getAccount()});return <FeedView account={a} moderation/>;}
