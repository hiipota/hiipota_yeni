import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('--- Şirket Logoları Eşleştiriliyor ---')

  const updates = [
    { slug: 'teknopark', logoUrl: '/logos/teknopark.png' },
    { slug: 'global-lojistik', logoUrl: '/logos/global-lojistik.png' },
    { slug: 'netcozum', logoUrl: '/logos/hiipota.png' }, // NetÇözüm using hiipota logo for now
    { slug: 'vadi-insaat', logoUrl: '/logos/arge.png' },
    { slug: 'mavi-marmara', logoUrl: '/logos/enerji.png' },
    { slug: 'anadolu-enerji', logoUrl: '/logos/enerji.png' },
    { slug: 'siber-guv', logoUrl: '/logos/teknopark.png' },
    { slug: 'hastane', logoUrl: '/logos/hastane.png' }
  ]

  // Actual tenants in DB might have different slugs, let's just map by name similarity if slug doesn't match
  const tenants = await prisma.tenant.findMany()

  for (const tenant of tenants) {
    let logoUrl = '/logos/logo1.png' // default
    
    if (tenant.name.toLowerCase().includes('teknopark')) logoUrl = '/logos/teknopark.png'
    else if (tenant.name.toLowerCase().includes('lojistik')) logoUrl = '/logos/global-lojistik.png'
    else if (tenant.name.toLowerCase().includes('hiipota')) logoUrl = '/logos/hiipota.png'
    else if (tenant.name.toLowerCase().includes('mühendislik') || tenant.name.toLowerCase().includes('arge')) logoUrl = '/logos/arge.png'
    else if (tenant.name.toLowerCase().includes('enerji')) logoUrl = '/logos/enerji.png'
    else if (tenant.name.toLowerCase().includes('hastane')) logoUrl = '/logos/hastane.png'
    
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { logoUrl }
    })
    console.log(`${tenant.name} -> ${logoUrl}`)
  }

  console.log('--- İşlem Tamamlandı ---')
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
