import {Avatar, Button, ButtonCell, Cell, List, Placeholder, Section} from '@telegram-apps/telegram-ui';
import {useState} from 'react';
import {useLocation} from 'react-router';
import {useTranslation} from 'react-i18next';
import {toast} from 'react-hot-toast';

import {deleteApiUserWishlistAccessLink, ServiceWishlist} from '@/backend-client';
import {Loading} from '@/components/Loading.tsx';
import {ToastBackendError} from '@/components/ToastBackendError/ToastBackendError.tsx';
import {getAcronymFromNameOrUsername} from '@/helpers/acronym.ts';
import {getFriendUsernameOrId} from '@/helpers/user.ts';
import {useBackendWishlistAccessList} from '@/hooks/useBackendWishlistAccessList.tsx';
import {showDestructivePopup} from '@/pages/helpers/popup.ts';

export function WishlistLinkAccessPage() {
  const {t} = useTranslation();
  const wishlist = useLocation().state as ServiceWishlist | undefined;
  const wishlistId = wishlist?.id;

  if (wishlistId === undefined) {
    throw t('invalidState');
  }

  const {accessList, isLoading, refetch} = useBackendWishlistAccessList(wishlistId);
  const [pendingUserId, setPendingUserId] = useState<number>();
  const users = (accessList?.users_with_link_access ?? [])
    .filter((user) => user.id !== undefined);

  const handleRemove = async (userId: number) => {
    setPendingUserId(userId);
    try {
      const confirmed = await showDestructivePopup(
        t('wishlist.linkAccess.confirmTitle'),
        t('wishlist.linkAccess.confirmMessage'),
        t('yes'),
        t('no'),
      );

      if (!confirmed) {
        return;
      }

      const {error} = await deleteApiUserWishlistAccessLink({
        query: {wishlist_id: wishlistId, user_id: userId},
      });

      if (error) {
        toast.error(<ToastBackendError error={error}/>);
        return;
      }

      await refetch();
    } catch {
      toast.error(t('wishlist.linkAccess.removeError'));
    } finally {
      setPendingUserId(undefined);
    }
  };

  return <List>
    <Section header={t('wishlist.linkAccess.title')}>
      {isLoading ? <Loading/> : !accessList ? (
        <ButtonCell onClick={refetch}>{t('wishlist.linkAccess.retry')}</ButtonCell>
      ) : users.length === 0 ? (
        <Placeholder description={t('wishlist.linkAccess.empty')}/>
      ) : users.map((user) => {
        const usernameOrId = getFriendUsernameOrId(user);
        return <Cell
          key={user.id}
          subtitle={user.name ? usernameOrId : undefined}
          before={<Avatar
            size={28}
            src={user.photo_url}
            acronym={getAcronymFromNameOrUsername(user.name, user.username)}
          />}
          after={<Button
            mode="plain"
            size="s"
            disabled={pendingUserId !== undefined}
            loading={pendingUserId === user.id}
            onClick={() => handleRemove(user.id!)}
          >
            {t('wishlist.linkAccess.remove')}
          </Button>}
        >
          {user.name || usernameOrId}
        </Cell>;
      })}
    </Section>
  </List>;
}
