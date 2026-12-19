// The last six routes are retired. No navigation, schema or sitemap entries point to them.
const legacy={
  image:['extract-signature-from-image/','/'],
  extractor:['signature-extractor/','/'],
  crop:['crop-signature-from-image/','/'],
  free:['signature-extractor-online-free/','/'],
  png:['signature-to-transparent-png/','/signature-background-remover/'],
  cleanup:['clean-up-signature-online/','/signature-background-remover/']
}
const groups={
  home:{home:'Signatures',image:'Photos & scans',extractor:'Ink styles',crop:'Forms to crop',free:'Export formats'},
  remover:{remover:'Paper types',cleanup:'Ink cleanup',png:'Transparency'}
}
const redirects=Object.values(legacy).map(([path,to])=>({from:'/'+path,to}))
module.exports={groups,redirects,legacy}
