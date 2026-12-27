import {ButtonCell, List, Section} from '@telegram-apps/telegram-ui';
import {FC, memo, useEffect, useRef, useState} from 'react';

import {
  deleteApiUserWishlist,
  patchApiUserWishlist,
  postApiUserWishlistShareRotate,
  ServiceUpdateWishlistRequest,
  ServiceWishlist,
} from '@/backend-client';
import {Page} from "@/components/Page.tsx";
import {useLocation, useNavigate, useOutlet} from "react-router";
import {useBackendFriends} from "@/hooks/useBackendFriends.tsx";
import {useBackendWishlistAccessList} from "@/hooks/useBackendWishlistAccessList.tsx";
import {EditWishlist} from "@/components/EditWishlist/EditWishlist.tsx";
import {toast} from "react-hot-toast";
import {ToastBackendError} from "@/components/ToastBackendError/ToastBackendError.tsx";
import {Loading} from "@/components/Loading.tsx";
import {useTranslation} from "react-i18next";
import {showDestructivePopup} from "@/pages/helpers/popup.ts";

const useLocationState = () => {
  const {state} = useLocation()
  return state as ServiceWishlist | undefined
}

export const EditWishlistPage: FC = memo(function EditWishlistPage() {
  const navigate = useNavigate();
  const {t} = useTranslation();

  const wishlist = useLocationState()
  const outlet = useOutlet()
  const [isRotatingLink, setIsRotatingLink] = useState(false)
  const rotationInProgress = useRef(false)

  useEffect(() => () => {
    rotationInProgress.current = false
  }, [])

  if (wishlist?.id === undefined) {
    throw t('invalidState')
  }

  const {friends, isLoading} = useBackendFriends();

  const {accessList, isLoading: isLoadingAccessList, refetch} = useBackendWishlistAccessList(wishlist.id)

  const handleDeleteWishlist = async () => {
    if (!await showDestructivePopup(
      t('wishlist.remove'),
      t('wishlist.removeQuestion'),
      t('yes'),
      t('no'))) {
      return
    }

    const toastId = toast.loading(t('wishlist.toast.removing'))

    const {error} = await deleteApiUserWishlist({
      query: {wishlist_id: wishlist.id!}
    });

    if (error) {
      toast.error(<ToastBackendError error={error}/>, {id: toastId})
      return
    }

    toast.success(t('wishlist.toast.removed'), {id: toastId})

    navigate(-1)
  };

  const handleSaveWishlist = async (newWishlist: ServiceUpdateWishlistRequest) => {
    const toastId = toast.loading(t('wishlist.toast.editing'))

    const {data, error} = await patchApiUserWishlist({
      body: newWishlist,
      query: {wishlist_id: wishlist.id!}
    });

    if (error) {
      toast.error(<ToastBackendError error={error}/>, {id: toastId})
      return
    }

    toast.success(t('wishlist.toast.edited'), {id: toastId})

    navigate(`..`, {replace: true, relative: "path", state: data})
  };

  const handleRotateShareLink = async () => {
    if (rotationInProgress.current) {
      return
    }

    rotationInProgress.current = true
    setIsRotatingLink(true)
    try {
      const confirmed = await showDestructivePopup(
        t('wishlist.linkAccess.rotateConfirmTitle'),
        t('wishlist.linkAccess.rotateConfirmMessage'),
        t('yes'),
        t('no'),
      )
      if (!confirmed || !rotationInProgress.current) {
        return
      }

      const {data, error} = await postApiUserWishlistShareRotate({
        query: {wishlist_id: wishlist.id!},
      })
      if (error) {
        toast.error(<ToastBackendError error={error}/>)
        return
      }
      if (!data?.share_uuid) {
        toast.error(t('wishlist.linkAccess.rotateError'))
        return
      }

      if (rotationInProgress.current) {
        navigate('.', {
          replace: true,
          preventScrollReset: true,
          state: {...wishlist, share_uuid: data.share_uuid},
        })
      }
      toast.success(t('wishlist.linkAccess.rotated'))
    } catch {
      toast.error(t('wishlist.linkAccess.rotateError'))
    } finally {
      if (rotationInProgress.current) {
        rotationInProgress.current = false
        setIsRotatingLink(false)
      }
    }
  }

  const friendsWithAccess = (accessList?.users_with_access ?? [])
    .flatMap(({id}) => id === undefined ? [] : [id])

  return <Page
    backNavFn={outlet ? undefined : () => {
      navigate(`..`, {replace: true, relative: "path", state: wishlist})
    }}>
    <div hidden={!!outlet}>
      {isLoading || isLoadingAccessList ? <Loading/> : <List>
        {accessList ? <EditWishlist
          wishlist={wishlist}
          friendsWithAccess={friendsWithAccess}
          friends={friends}
          onSave={handleSaveWishlist}
          onDelete={handleDeleteWishlist}
          onOpenLinkAccess={() => navigate('link-access', {state: wishlist})}
          onRotateShareLink={handleRotateShareLink}
          isRotatingLink={isRotatingLink}
        /> : <Section>
          <ButtonCell onClick={refetch}>{t('wishlist.linkAccess.retry')}</ButtonCell>
        </Section>}
      </List>}
    </div>
    {outlet}
  </Page>
});
